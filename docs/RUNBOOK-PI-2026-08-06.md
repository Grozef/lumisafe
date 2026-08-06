# Runbook — remettre la chaîne LumiSafe en marche sur le Raspberry Pi

Rédigé le 2026-08-06, pour Cédric. Chaque affirmation est tracée au fichier et à la ligne.

Contexte : l'installation du 2026-08-06 n'affichait que des données de démonstration.
Cause identifiée (vérifiée dans le bundle livré, pas dans le source) : `npm run build`
sans variable d'environnement produisait un build mocké, dont toute la branche HTTP
était élaguée par rollup. Corrigé — voir section 4.

---

## 0. Ce qu'il ne faut PAS attendre de cette chaîne aujourd'hui

À lire avant de débugger quoi que ce soit : trois écrans de l'application sont vides
par construction, ce n'est pas une panne.

- Le module C ne publie QUE la détection de mouvement. Un seul appel
  `mosquitto_publish` dans tout le dépôt, sur `TOPIC_MOTION`
  (`Lumisafe_pir/src/mqtt_client.c:57`) ; `include/config.h:24` ne définit que ce topic.
  Rien n'est publié sur `sound` ni `vibration`.
- Conséquence directe : aucun événement de vandalisme ne peut exister. Le service Python
  s'abonne bien à `TOPIC_SOUND` et `TOPIC_VIBRATION` (`lumisafe/mqtt_client.py:61-65`),
  mais personne n'émet dessus. L'écran Alertes de l'app interroge
  `/events?event_type=vandalism` (`HttpIncidentRepository.ts:58`) : il restera vide.
- L'écran Détail capteurs renvoie une erreur « non implémenté »
  (`HttpCapteurRepository.ts:9-13`) : l'API n'expose aucune route de mesures, seulement
  `/health`, `/status`, `/events`, `/events/latest` (`lumisafe_python/api/main.py:52-101`).
- L'écran Commandes ne pilote rien : décision d'archi du 2026-08-04, le module C est
  autonome et ne s'abonne à aucun canal de commande.

Le seul signal capteur réellement visible de bout en bout aujourd'hui : le PIR
(mouvement), qui remonte en événements `motion`.

Le contrat micro/accéléromètre est écrit mais non validé :
`lumisafe_python/CONTRACT_CAPTEURS.md`.

---

## 1. Broker Mosquitto

Le service Python se connecte en TLS, jamais en clair
(`lumisafe_python/lumisafe/config.py`) :

- hôte `localhost`, port `8883`
- certificat CA attendu : `/etc/mosquitto/certs/ca.crt`
- utilisateur `python_client`

Vérifier que le broker écoute :

```bash
sudo systemctl status mosquitto
ss -lntp | grep 8883
```

L'ACL doit autoriser `python_client` en lecture sur `lumisafe/lamppost1/#` et en écriture
sur `lumisafe/lamppost1/commands/#` (README section 6).

Point de vigilance côté C : `src/mqtt_client.c:67`, `mosquitto_loop()` est appelé sans
tester son code de retour. Si le broker a redémarré depuis le lancement du module C,
celui-ci a cessé de publier en silence, sans rien écrire dans les logs. Dans le doute,
redémarrer le service C avant de conclure à une panne ailleurs.

---

## 2. Service MQTT Python

Il a besoin du broker pour démarrer.

```bash
cd ~/lumisafe_python
source venv/bin/activate
export LUMISAFE_MQTT_PASSWORD="<le vrai mot de passe python_client>"
export LUMISAFE_DB_PATH=/home/pi/lumisafe/history.db   # sort la base du dépôt
python3 main.py
```

Sortie attendue (README section 4) :

```
LumiSafe - service Python démarré. Ctrl+C pour arrêter.
[mqtt] Connecté au broker (localhost:8883)
[mqtt] Abonné à lumisafe/lamppost1/motion
```

Sans `LUMISAFE_MQTT_PASSWORD`, la valeur retombe sur le placeholder
`CHANGE_ME_MOT_DE_PASSE_FORT` et la connexion échoue bruyamment — c'est voulu.

Test sans matériel, pour vérifier que la chaîne écrit bien en base :

```bash
mosquitto_pub -h localhost -p 8883 --cafile /etc/mosquitto/certs/ca.crt \
  -u sensor_client -P <mot_de_passe_sensor> \
  -t "lumisafe/lamppost1/motion" -m "detected"
```

---

## 3. API REST

Process séparé du service MQTT. Elle démarre même sans broker et sans matériel : la base
se crée toute seule au premier accès (README section 9).

```bash
cd ~/lumisafe_python
source venv/bin/activate
export LUMISAFE_API_KEY="<clé générée>"        # sinon toute route protégée rend 500
export LUMISAFE_DB_PATH=/home/pi/lumisafe/history.db   # LA MÊME que le service MQTT
uvicorn api.main:app --host 0.0.0.0 --port 8000
```

Générer une clé si besoin :

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

Piège à éviter : si `LUMISAFE_DB_PATH` diffère entre le service MQTT et l'API, chacun
ouvre une base différente et l'API renverra `count: 0` en permanence alors que les
détections arrivent bien. Le défaut est un fichier dans le dépôt
(`lumisafe_python/lumisafe.db`), donc l'oubli est silencieux.

### Contrôles, dans cet ordre

```bash
# 1. l'API répond (aucune authentification sur cette route)
curl http://localhost:8000/health

# 2. la clé est acceptée (401 = mauvaise clé, 500 = clé serveur non configurée)
curl -H "X-API-Key: $LUMISAFE_API_KEY" http://localhost:8000/status

# 3. les détections arrivent en base
curl -H "X-API-Key: $LUMISAFE_API_KEY" "http://localhost:8000/events?limit=5"

# 4. depuis un autre poste du LAN, pour valider l'exposition réseau
curl -H "X-API-Key: <clé>" http://<ip-du-pi>:8000/events?limit=5
```

Lecture du résultat de l'étape 3 :

- des événements `motion` -> la chaîne C -> MQTT -> Python -> SQLite fonctionne, le
  problème est côté application (section 4)
- `count: 0` -> rien n'arrive du module C : reprendre aux sections 1 et 2
- `500` -> `LUMISAFE_API_KEY` n'est pas exporté dans le shell qui lance uvicorn
  (`lumisafe_python/api/auth.py:27-33`)

Swagger : `http://<ip-du-pi>:8000/docs`

### 422 Unprocessable Content — lire le corps, il désigne la cause

Un 422 n'est jamais un problème d'authentification : c'est FastAPI qui rejette la requête
AVANT d'entrer dans la fonction. Le header `X-API-Key` est déclaré obligatoire
(`api/auth.py:25`, `Header(...)`), donc son absence échoue à la validation et ne peut pas
produire un 401.

Trois causes, distinguables par le champ `type` du corps JSON. Réponses ci-dessous
reproduites en local le 2026-08-06 (API lancée sans broker ni matériel, base vide) :

| Cause | Corps de la réponse |
|---|---|
| header absent | `{"type":"missing","loc":["header","x-api-key"],"msg":"Field required"}` |
| `event_type` hors motif | `{"type":"string_pattern_mismatch","loc":["query","event_type"],...}` |
| `limit` hors bornes 1..500 | `{"type":"greater_than_equal","loc":["query","limit"],...}` |

Pour comparaison, sur la même API : mauvaise clé -> `401 {"detail":"Clé API invalide."}` ;
clé correcte -> `200 {"count":0,"events":[]}`.

La requête que fait réellement l'application, `/events?event_type=vandalism&limit=50`
(`HttpIncidentRepository.ts:58`), est valide — vérifiée en 200. Un 422 venant de l'app
signifie donc que la clé n'a pas été saisie ou n'a pas été retrouvée dans le stockage :
`HttpClient.ts` n'ajoute le header que si une clé existe
(`...(cle ? { 'X-API-Key': cle } : {})`), sinon la requête part nue.

Côté application, ce cas est traité depuis le 2026-08-06 : `HttpClient.ts` lit le corps de
la réponse au lieu de se fier au seul code HTTP, et distingue les deux causes par `loc[0]`
— `header` donne `unauthorized` (l'écran renvoie au login), `query` donne `validation` avec
le paramètre fautif nommé. Auparavant tout 422 tombait dans `'unknown'` et affichait
« HTTP 422 sur /events », sans cause exploitable. Couvert par
`src/infrastructure/http/HttpClient.errors.spec.ts`, écrit sur les corps de réponse réels
reproduits ci-dessous.

### Reproduire tout ça SANS le Raspberry Pi

L'API n'a besoin ni du broker, ni du matériel, ni de la base : elle se crée vide au premier
accès. Depuis n'importe quel poste ayant le dépôt :

```bash
cd lumisafe_python
LUMISAFE_API_KEY="CLE_DE_TEST" LUMISAFE_DB_PATH=/tmp/test.db \
  ./venv/Scripts/python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8011

# dans un autre terminal
curl -i "http://127.0.0.1:8011/events?limit=5"                          # 422, header absent
curl -i -H "X-API-Key: mauvaise" "http://127.0.0.1:8011/events?limit=5"  # 401
curl -i -H "X-API-Key: CLE_DE_TEST" "http://127.0.0.1:8011/events?limit=5"  # 200
```

Sous Linux/macOS, remplacer `./venv/Scripts/python.exe` par `./venv/bin/python3`.

---

## 4. Application

Le correctif est appliqué dans le dépôt : les mocks sont désormais opt-in
(`lumisafe/app/src/shared/config.ts`). Un `npm run build` sans aucune variable
d'environnement produit maintenant un build qui parle à la vraie API, avec
`http://lumisafe.local:8000` comme adresse par défaut — HTTP et port 8000, ce que sert
réellement uvicorn (l'ancien défaut, `https://lumisafe.local:8443`, ne pouvait pas
aboutir).

```bash
cd lumisafe/app
npm ci
npm run build          # bundle temps réel, adresse par défaut lumisafe.local:8000
```

Si le nom mDNS `lumisafe.local` ne résout pas sur le réseau, rebuilder avec l'IP :

```bash
VITE_LAN_API_URL=http://192.168.X.X:8000 npm run build
```

La clé API n'est PAS dans le build : elle se saisit à l'écran de connexion de
l'application et se range dans le stockage de l'appareil. Toute variable `VITE_*` est
inlinée en clair dans le JavaScript servi — n'y mettre jamais de secret.

### Vérifier qu'un build est bien en mode réel

Ne pas se fier au fait que le build passe : un build mocké compile parfaitement. Le seul
contrôle valable porte sur le contenu du bundle produit.

```bash
grep -l "X-API-Key" dist/assets/*.js      # doit renvoyer un fichier
grep -l "Rue des Lilas" dist/assets/*.js  # ne doit RIEN renvoyer (= fixtures absentes)
```

Si `Rue des Lilas` apparaît, le bundle est un build de démonstration : il ne fera jamais
la moindre requête réseau, quelle que soit la configuration du Pi.

CORS : l'API accepte actuellement toutes les origines en GET avec le header `X-API-Key`
(`lumisafe_python/api/main.py:42-47`). Une application servie depuis n'importe quel hôte
du LAN fonctionnera donc, mais ce `allow_origins=["*"]` est à restreindre avant toute
mise en service réelle.

---

## 5. Démarrage automatique

Deux services systemd distincts (README section 10) :

- service MQTT : `ExecStart=/home/pi/lumisafe_python/venv/bin/python3 /home/pi/lumisafe_python/main.py`
- API : `ExecStart=/home/pi/lumisafe_python/venv/bin/uvicorn api.main:app --host 0.0.0.0 --port 8000`

Les variables `LUMISAFE_MQTT_PASSWORD`, `LUMISAFE_API_KEY` et `LUMISAFE_DB_PATH` doivent
être déclarées dans les unités systemd (`Environment=` ou `EnvironmentFile=`), pas
seulement dans un shell interactif : c'est la cause d'échec la plus fréquente au premier
redémarrage.
