# Passation — 2026-08-04

Pour Thélia (module Python) et Cédric (module C). Rédigé après intégration du dépôt
`lumisafe_python` au monorepo et audit complet des trois modules (74 fichiers).

Tout ce qui suit est tracé au code : chaque point cite le fichier et la ligne. Rien n'est
supposé — les affirmations d'absence viennent d'un `grep` récursif sur le dépôt entier.

---

## 1. Ce qui a été décidé (et qui vous concerne)

Trois ruptures d'articulation ont été trouvées entre les modules. Les arbitrages sont pris,
consignés dans `docs/documentation_claude/DECISIONS.md` et reportés au CDC v1.2.

Le module C reste autonome. Il pilote sa LED directement depuis la lecture du capteur et ne
s'abonne à aucun canal de commande. Conséquence : la publication de `commands/light` a été retirée
du service Python — elle n'avait aucun consommateur (vérifié par `grep` sur tout le monorepo).
Cédric, il n'y a donc rien à implémenter de ce côté : c'est un retrait, pas une demande.

L'API reste en lecture seule. Aucune route d'écriture ne sera ajoutée pour piloter la lampe :
avec un C autonome, un `POST` donnerait un bouton qui ne change rien physiquement. L'application
signale ces fonctions comme indisponibles au lieu de simuler un succès.

L'authentification passe par la clé API existante, saisie à l'écran de connexion de
l'application et rangée dans le stockage sécurisé de l'appareil. Pas de flux JWT : il faudrait
comptes, hachage, émission et rafraîchissement pour un unique consommateur, sans modèle
utilisateur au CDC. Rien à faire côté Python, `api/auth.py` convient tel quel.

---

## 2. Pour Cédric — module C (`Lumisafe_pir`)

Le dépôt n'a PAS été touché : la décision « le C ne bouge pas » du 2026-07-30 a été respectée.
`git status` vide, toujours sur `0f855c3`. Les deux points ci-dessous sont donc à ta main.

### 2.1 Aucune reconnexion MQTT — `src/mqtt_client.c:67`

```c
void mqtt_loop(void) {
    mosquitto_loop(mosq, 0, 1);
}
```

Le code de retour n'est pas testé. Si le broker tombe ou que le lien réseau saute, `mosquitto_loop`
échoue en boucle et le module cesse silencieusement de publier les détections — jusqu'au
redémarrage manuel du service. Rien dans les logs ne le signale.

Piste : tester le retour et appeler `mosquitto_reconnect()` en cas d'erreur. À noter que
`mosquitto_loop_forever()` gère la reconnexion automatiquement, mais il bloque — il faudrait alors
déplacer la scrutation du capteur dans un callback ou un thread, ce qui change la structure de
`main.c`. La reconnexion explicite est probablement le chemin le plus court.

### 2.2 Mot de passe MQTT en dur dans un header versionné — `include/config.h:19`

```c
#define MQTT_PASSWORD    "CHANGE_ME_MOT_DE_PASSE_FORT"
```

Tant que c'est le placeholder, aucun risque. Le jour où tu renseignes le vrai mot de passe, il part
dans git avec le commit. Le module Python a résolu le même problème en lisant
`LUMISAFE_MQTT_PASSWORD` dans l'environnement (`lumisafe/config.py:22`) — la même approche marche
en C avec `getenv()`.

### 2.3 Points mineurs, à ta discrétion

- `src/main.c:58` — `led_set(false)` est redondant : `led_cleanup()` éteint déjà la LED (`src/led_actuator.c:39`).
- `src/gpio_sensor.c:25` et `src/led_actuator.c:25` — sur le chemin d'erreur, `gpiod_chip_close()` est appelé mais le pointeur statique n'est pas remis à `NULL`. Sans conséquence aujourd'hui (l'appelant sort immédiatement), mais c'est un `use-after-free` en puissance si l'ordre d'appel change.
- `src/led_actuator.c:10` — le chip GPIO est ouvert une seconde fois alors que `gpio_sensor.c:10` l'a déjà ouvert. Deux handles sur le même chip : ça fonctionne, c'est juste redondant.

### 2.4 Contrainte découverte en montant la CI : tu es lié à libgpiod 1.x

Le code utilise `gpiod_chip_open_by_name()`, `struct gpiod_line`, `gpiod_line_request_input()` et
`gpiod_line_get_value()`. Ce sont des appels de l'API libgpiod v1. La v2 est une réécriture complète
qui les a purement supprimés — il n'existe pas de traduction 1:1.

Concrètement : Ubuntu 22.04 fournit libgpiod 1.6.3 et compile ton code ; Ubuntu 24.04 fournit 2.1.2
et ne le compile pas. C'est pour ça que la CI que j'ai préparée tourne dans un conteneur `ubuntu:22.04`
épinglé, avec le motif écrit en commentaire dans le fichier.

Ça ne te gêne pas aujourd'hui : Raspberry Pi OS Bookworm est sur libgpiod 1.x. Mais le jour où le Pi
passe sur une base plus récente, le module ne compilera plus sans réécriture de `gpio_sensor.c` et
`led_actuator.c`. À garder en tête si la question du portage se pose.

### 2.5 En attente de toi : le contrat capteurs

`lumisafe_python/CONTRACT_CAPTEURS.md` te propose un contrat MQTT pour le micro et
l'accéléromètre : topics `lumisafe/lamppost1/sound` et `.../vibration`, charge utile en nombre
texte brut (ex. `"72.4"`), fréquence 2 à 5 Hz. Le seuillage reste côté Python pour être ajustable
sans recompiler. Le service Python est déjà prêt à les consommer. Quatre cases à valider en fin de
ce document — c'est le dernier point bloquant côté matériel.

---

## 3. Pour Thélia — service Python (`lumisafe_python`)

Le dépôt a été modifié. Cinq correctifs appliqués, détaillés ci-dessous — relis-les, ce sont tes
fichiers.

### 3.1 Correctif majeur : inondation du broker et de la base

C'était le défaut le plus coûteux. `_apply_vandalism_decision` publiait l'alerte MQTT et insérait
une ligne SQLite à CHAQUE lecture de capteur, pas seulement sur changement d'état. À la
fréquence prévue au contrat (2 à 5 Hz), cela représentait 2 à 5 publications et 2 à 5 `INSERT` par
seconde en continu, soit de l'ordre de 200 000 à 400 000 lignes par jour pour une poignée
d'événements réels.

Le défaut était LATENT : le module C ne publie pas encore `sound`/`vibration`, donc rien
n'inondait quoi que ce soit. Mais il se serait déclenché à la première simulation `mosquitto_pub`
de la section 7 de ton README, et en continu dès que Cédric aurait branché les capteurs.

Correctif : un champ `changed` a été ajouté à `VandalismDecision` (`lumisafe/vandalism_handler.py`),
et `main.py` sort immédiatement quand la décision ne correspond à aucun changement d'état. C'est le
même principe que celui déjà appliqué côté C, qui ne publie que sur transition.

Vérifié : 25 lectures simulées (10 au-dessus du seuil, 10 en dessous, 5 au-dessus) produisent
3 actions au lieu de 25, aux positions attendues.

### 3.2 Retrait de la commande d'éclairage

`publish_light_command` a été supprimée de `lumisafe/mqtt_client.py`, son appel retiré de
`main.py`, et `TOPIC_LIGHT_COMMAND` retiré de `lumisafe/config.py` — conséquence directe de la
décision « C autonome ». `publish_alert_command` est conservée : elle, elle a un sens.

`TOPIC_COMMANDS` (`lumisafe/config.py:29`) n'est utilisé nulle part. Il était déjà inutilisé avant
mes modifications, je ne l'ai donc pas touché — à toi de voir.

### 3.3 Horodatage des photos en heure locale — corrigé

`camera_controller.py` nommait les fichiers avec `datetime.now()`, donc en heure locale, alors que
`event_store.py:103` enregistre `created_at` en UTC. Hors fuseau UTC, le nom du fichier photo et
l'horodatage en base du même événement ne concordaient pas. Passé en `datetime.now(timezone.utc)`.

### 3.4 Abonnements MQTT sans callback — corrigé

`_handle_connect` souscrivait à `sound` et `vibration` même quand les callbacks correspondants
valaient `None`. Les messages étaient alors reçus puis silencieusement jetés, sans trace. Les
abonnements sont désormais conditionnés à la présence du callback.

### 3.5 Non corrigé volontairement — connexion SQLite

`event_store.py:68` ouvre et ferme une connexion à chaque opération. C'était signalé comme un
problème de performance, mais son impact venait entièrement du flood décrit en 3.1, que le filtre
de transition supprime à la source. Une fois les écritures ramenées aux seules transitions, le coût
devient négligeable. Refactoriser la connexion en plus aurait introduit un risque de threading
(`check_same_thread`) pour un gain nul. À revoir seulement si le volume augmente réellement.

### 3.6 Points ouverts côté API

- CORS (`api/main.py:44`) : `allow_origins=["*"]`. Documenté comme provisoire dans ton code, et il l'est resté faute de connaître l'origine réelle du tableau de bord. À restreindre dès qu'elle est connue.
- Clé API non-ASCII (`api/auth.py:34`) : `secrets.compare_digest` lève `TypeError` si la clé reçue contient des caractères non-ASCII, ce qui produit un 500 au lieu d'un 401. Encoder les deux opérandes en `bytes` avant comparaison suffit.
- Acquittement d'incident : l'application a un bouton « Acquitter » qui ne peut rien faire — l'API n'a pas de route d'écriture et le schéma `events` ne stocke pas cet état. C'est un vrai besoin métier (un agent doit pouvoir marquer une alerte comme traitée). Ça demanderait une colonne `acknowledged` et un `POST /events/{id}/ack`. Je ne l'ai pas fait : c'est une fonctionnalité dans ton dépôt, pas un correctif, et ça touche le CDC. À arbitrer ensemble.
- Photos non servies : `photo_path` renvoie un chemin serveur, pas une URL téléchargeable. Ton README le signale déjà. Tant qu'il n'y a pas d'endpoint de service de fichier, l'application ne peut pas afficher les captures.

---

## 4. Ce qui a changé côté application (pour information)

Vous n'avez rien à faire ici, mais le contrat que vous exposez est désormais consommé pour de vrai.

L'application appelait `/api/lampadaires`, `/api/incidents`, `/api/devices/{id}/capteurs` et
`/api/auth/login` — AUCUNE de ces routes n'existe. Elle envoyait aussi
`Authorization: Bearer <jeton>` là où l'API attend `X-API-Key`. Rien ne cassait en pratique parce
que le mode maquette est actif par défaut, mais le premier passage en mode réel aurait échoué
intégralement.

Les adaptateurs consomment maintenant les routes réelles :

| Fonction de l'app | Route consommée | État |
|---|---|---|
| État des lampadaires | `GET /status` | fonctionne |
| Liste des incidents | `GET /events?event_type=vandalism` | fonctionne |
| Connexion | `GET /status` (sonde de validité de la clé) | fonctionne |
| Piloter un lampadaire | — | indisponible, signalé à l'utilisateur |
| Acquitter un incident | — | indisponible, signalé à l'utilisateur |
| Mesures de capteurs | — | indisponible, signalé à l'utilisateur |

Un point de vigilance découvert au passage et qui vaut pour tout le monde : les variables
d'environnement préfixées `VITE_` sont inlinées EN CLAIR dans le JavaScript livré. Une clé API
placée là est lisible par quiconque ouvre l'application. Vérifié par un build témoin : la valeur
sentinelle se retrouvait telle quelle dans `dist/assets/index-*.js`. C'est pour ça que la clé est
désormais saisie à la connexion et stockée sur l'appareil.

---

## 5. Comment vérifier de votre côté

```bash
# Service Python — compilation et cohérence
cd lumisafe_python
python -m compileall lumisafe api main.py

# Vérifier le filtre de transition (sans broker ni matériel)
python -c "
from lumisafe.vandalism_handler import VandalismHandler
h = VandalismHandler()
print(sum(h.handle_sound(v).changed for v in [75.0]*10 + [40.0]*10))  # attendu: 2
"

# Module C — le dépôt est intact
git -C Lumisafe_pir status    # doit être vide, sur 0f855c3
```

L'audit complet des trois modules est dans `revue/audit-20260804-1030.html`, À LA RACINE du
monorepo (38 findings, 74 fichiers couverts). Ne pas le chercher dans `lumisafe/revue/` : ce
dossier-là contient un audit plus ancien (2026-07-09) qui ne couvrait que l'application. Les points
ci-dessus sont extraits du nouveau ; le reste est de la dette mineure.

Limite de vérification à connaître : rien n'a été testé en conditions réelles. Ni broker
Mosquitto, ni Raspberry Pi, ni application sur appareil n'étaient disponibles. Les correctifs sont
validés par compilation, contenu du bundle livré et test unitaire du filtre de transition — pas par
une donnée traversant réellement le système. Le premier montage complet reste à faire.

---

## 6. À valider par retour

Cédric :

- [ ] Le format « nombre brut en texte » pour `sound` / `vibration` te convient (plutôt que du JSON)
- [ ] Les noms de topics `sound` et `vibration` conviennent
- [ ] La fréquence de 2 à 5 Hz est réaliste avec ton montage
- [ ] Le micro et l'accéléromètre du kit correspondent bien à ce qui est prévu
- [ ] Tu prends la reconnexion MQTT (§ 2.1) et l'externalisation du mot de passe (§ 2.2)

Thélia :

- [ ] Tu valides les cinq correctifs appliqués à ton dépôt (§ 3.1 à 3.4)
- [ ] Décision sur l'acquittement d'incident : on l'ajoute, ou on retire le bouton de l'application
- [ ] Origine réelle du tableau de bord, pour fermer le CORS
