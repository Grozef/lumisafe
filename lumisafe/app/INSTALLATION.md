# Installer, configurer et builder l'application

Procédure complète pour partir d'un clone vierge et obtenir une application qui parle à
l'API du Raspberry Pi. À suivre dans l'ordre.

Aucun nom de personne dans ce document : il vit dans un dépôt qui peut être public.

---

## 0. Le piège à connaître avant tout le reste

Deux fichiers ne sont PAS versionnés (`lumisafe/app/.gitignore`) :

- `.env` — ta configuration locale
- `dist/` — le bundle réellement servi

Conséquence : un `git pull` ne corrige jamais ces deux-là. Si une installation affiche des
données de démonstration (« Rue des Lilas », « Parking Nord »), c'est presque toujours l'un
des deux, jamais le code.

En particulier : une ancienne version de ce README recommandait `cp .env.example .env` avec
`VITE_USE_MOCKS=true`. Si tu as suivi cette consigne un jour, ton `.env` force encore les
maquettes et gagne contre tout ce qui a été corrigé depuis. Vérifie-le en premier.

---

## 1. Prérequis

- Node.js 20 ou plus récent (`node -v`)
- npm (fourni avec Node)

---

## 2. Installer

```bash
git clone git@github.com:<compte>/lumisafe.git
cd lumisafe/lumisafe/app
npm ci
```

`npm ci` plutôt que `npm install` : il respecte le `package-lock.json` à la lettre.

---

## 3. Configurer

```bash
cp .env.example .env
```

Puis éditer `.env` :

```bash
# Adresse de l'API Python. uvicorn sert en HTTP sur le port 8000, pas en HTTPS.
# Mets l'IP du Pi si le nom mDNS ne résout pas sur ton réseau — c'est le cas le plus
# fréquent hors macOS (Windows sans Bonjour, Android, Wi-Fi invité).
VITE_LAN_API_URL=http://192.168.X.X:8000

# Laisse false. true = mode démonstration hors ligne, sans aucun appel réseau.
VITE_USE_MOCKS=false
```

Ne mets JAMAIS la clé API ici. Toute variable `VITE_*` est écrite en clair dans le
JavaScript livré ; n'importe qui ouvrant le bundle la lirait. La clé se saisit à l'écran de
connexion de l'application et reste sur l'appareil.

Ne définis `VITE_CLOUD_API_URL` que si un backend cloud existe réellement. Laissée vide,
l'application dit franchement que le Pi est injoignable ; renseignée à tort, elle enverrait
tous les appels vers une adresse morte.

Vérifier l'adresse AVANT de builder, depuis le poste qui servira l'application :

```bash
curl http://192.168.X.X:8000/health     # doit renvoyer {"status":"ok"}
```

Si ça ne répond pas, inutile de builder : le problème est réseau ou côté API (section 6).

---

## 4. Builder

```bash
rm -rf dist
npm run build
```

`rm -rf dist` n'est pas cosmétique : sans ça tu peux servir un ancien bundle sans t'en
apercevoir, `dist/` n'étant pas versionné.

`npm run build` enchaîne `vue-tsc --noEmit` puis `vite build`. Il échoue si les types sont
cassés.

### Vérifier le bundle — obligatoire

Un build vert ne prouve rien. En mode maquette, rollup supprime toute la couche HTTP du
bundle et la compilation reste parfaitement verte. Le seul contrôle valable porte sur le
fichier produit :

```bash
grep -l "X-API-Key" dist/assets/*.js       # DOIT renvoyer un fichier
grep -l "Rue des Lilas" dist/assets/*.js   # NE DOIT RIEN renvoyer
```

Si le second renvoie quelque chose, le bundle est une démonstration : il ne fera aucune
requête réseau, quelle que soit la configuration du Pi. Reprends à la section 3.

---

## 5. Servir

`dist/` est un site statique. N'importe quel serveur de fichiers convient :

```bash
npx vite preview --host --port 8080
# ou
python3 -m http.server 8080 --directory dist
```

Attention au contenu mixte : si tu sers la page en HTTPS alors que l'API est en HTTP, le
navigateur bloque tous les appels et l'application affiche une erreur réseau. Sert en HTTP
tant que l'API n'a pas de TLS.

Développement (rechargement à chaud, pas de build) :

```bash
npm run dev        # http://localhost:5173
```

---

## 6. Côté Raspberry Pi — ce qui doit tourner

L'application ne sert à rien si l'API ne répond pas. Deux services indépendants :

```bash
cd lumisafe_python
source venv/bin/activate

# service MQTT : lit le broker, écrit en base. A besoin du broker pour démarrer.
export LUMISAFE_MQTT_PASSWORD="<mot de passe du compte python>"
export LUMISAFE_DB_PATH=/home/pi/lumisafe/history.db
python3 main.py

# API REST, dans un autre terminal. Démarre même sans broker ni matériel.
export LUMISAFE_API_KEY="<clé générée>"
export LUMISAFE_DB_PATH=/home/pi/lumisafe/history.db   # LA MÊME que ci-dessus
uvicorn api.main:app --host 0.0.0.0 --port 8000
```

Trois points qui font perdre du temps :

- `--host 0.0.0.0` et non `127.0.0.1`, sinon l'API n'est joignable que depuis le Pi lui-même.
- `LUMISAFE_DB_PATH` doit être IDENTIQUE pour les deux services. Sinon chacun ouvre sa propre
  base et l'API renvoie éternellement `count: 0` alors que les détections arrivent bien.
- Sans `LUMISAFE_API_KEY`, toute route protégée répond 500. C'est volontaire.

Générer une clé :

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

---

## 7. Tester l'API sans le Raspberry Pi

L'API démarre sans broker, sans capteur et sans base : elle se crée vide au premier accès.
Utile pour valider l'application depuis n'importe quel poste.

```bash
cd lumisafe_python
LUMISAFE_API_KEY="CLE_DE_TEST" LUMISAFE_DB_PATH=/tmp/test.db \
  ./venv/bin/python3 -m uvicorn api.main:app --host 127.0.0.1 --port 8011
```

Sous Windows, remplacer `./venv/bin/python3` par `./venv/Scripts/python.exe`.

Puis builder l'application contre elle :

```bash
VITE_LAN_API_URL=http://127.0.0.1:8011 VITE_USE_MOCKS=false npm run build
```

---

## 8. Diagnostic

| Symptôme | Cause | Correctif |
|---|---|---|
| Données de démonstration à l'écran | `.env` contient `VITE_USE_MOCKS=true`, ou `dist/` périmé | corriger `.env`, puis `rm -rf dist && npm run build` |
| « Aucune API joignable (essayé ...) » | l'adresse indiquée n'a pas répondu au ping `/health` | vérifier l'IP, que l'API tourne, et `--host 0.0.0.0` |
| « Clé API absente : reconnecte-toi » | requête partie sans header `X-API-Key` | se reconnecter et saisir la clé |
| « Clé API invalide. » | la clé saisie ne correspond pas à `LUMISAFE_API_KEY` | ressaisir la bonne clé |
| Erreur 500 sur toutes les routes | `LUMISAFE_API_KEY` non exportée côté serveur | l'exporter dans le shell qui lance uvicorn |
| `count: 0` alors que le capteur détecte | `LUMISAFE_DB_PATH` différent entre les deux services | même valeur pour les deux, puis redémarrer |
| Rien ne remonte du capteur | le module C a perdu le broker et ne le signale pas | redémarrer le service C |

---

## 9. Ce que l'application n'affichera pas, et pourquoi

Ce ne sont pas des pannes, ce sont des fonctions en attente d'une décision. Détail et
propriétaires dans `docs/BLOCAGES-2026-08-06.md`.

- Écran Alertes vide : le module C ne publie que la détection de mouvement, aucun événement
  de vandalisme ne peut donc exister.
- Détail capteurs indisponible : l'API n'expose aucune route de mesures.
- Boutons de commande inactifs : le module C pilote sa LED en local et ne s'abonne à aucun
  canal de commande.
- Pas de rafraîchissement automatique : l'API n'expose aucun canal temps réel.
