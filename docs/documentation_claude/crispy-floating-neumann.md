# Plan LumiSafe — Communication externe sécurisée, contexte projet, archi front/app

Version précisée du 2026-07-09 (original approuvé : `~/.claude/plans/crispy-floating-neumann.md`).
Mise à jour : état d'avancement réel, contrat d'API locale v0 dérivé du code app existant,
schémas edge Python, reste-à-faire app issu de l'audit `revue/audit-20260709-0753.html`.

## Context

LumiSafe est un projet IoT greenfield (Raspberry Pi 5) de monitoring de l'éclairage public.
Base établie (présentation Team-Rocket 18 slides + `cahier-des-charges.md`) :
- Firmware C/C++ pilote capteurs + lumière (GPIO), au plus près du matériel (slide 9). Livré
  (dépôt `Lumisafe_pir`) : capteur PIR HC-SR501 (présence tout-ou-rien, pas de mesure de distance),
  LED pilotée en direct sur GPIO sans module relais, extinction sans temporisation, MQTT en TLS +
  identifiants (pas de certificat client), topic unique `motion` en texte brut, aucun canal de
  commande entrant (le C ne bouge pas pour l'instant — voir §§ ci-dessous).
- Service Python : logique, API locale, base de données, alertes (slide 9).
- Bus MQTT interne découple les deux (aucun appel direct — slide 9).
- Fonctionnement LOCAL-FIRST : opérationnel même sans internet permanent (slide 12).
- Besoin : alerter les autorités locales / l'agent de sécurité en cas d'incident (slide 7),
  émettre de la télémétrie dev, à terme reconnaissance faciale + facturation (slide 8, RGPD slide 17).
- App mobile de supervision Ionic/Capacitor cliente de l'API locale (section Ionic du CDC).

Arbitrages validés :
- Communication externe = HYBRIDE (local-first + sync opportuniste + fallback direct).
- Périmètre = VISION PRODUIT LONG TERME (archi cible, sans contrainte du prototype 3 semaines).
- App = Vue 3 + Ionic + Capacitor (script setup, TS, Pinia).

## État d'avancement (2026-07-09)

| Livrable | État |
|----------|------|
| CONTEXT.md / SESSION.md / DECISIONS.md (Partie 2) | fait |
| CDC full (.md + .html) | fait — 14 [À COMPLÉTER] restants |
| Firmware C/C++ (Lumisafe_pir) | fait — PIR + LED + MQTT TLS/mot de passe, topic `motion` unique texte brut, pas de canal de commande entrant |
| App mobile `app/` clean archi (Partie 3) | scaffold fait, vérifié (vue-tsc 0 erreur, Vitest 1/1, build OK) ; reste-à-faire listé en Partie 3 |
| Repo edge Python (Partie 1) | à faire — prochaine étape |
| Backend cloud | non commencé (dernier) |

---

## Partie 1 — Communication externe sécurisée (modèle hybride)

### Principe
Le Pi reste autonome. Le bus MQTT interne (Mosquitto local) C/C++ <-> Python ne change pas.
On ajoute un service Python "gateway" (connecteur) qui :
1. S'abonne aux topics d'alerte et de télémétrie du bus interne.
2. Bufferise en file locale persistante (store-and-forward) quand hors ligne.
3. Synchronise de façon opportuniste vers un backend cloud quand une connexion est dispo.
4. Fallback : si le backend est injoignable, envoi direct via API provider pour les alertes CRITIQUES (SMS autorités).

### Flux
```
C/C++ --MQTT interne--> Python (logique) --publish alert/telemetry--> Gateway
Gateway --> Outbox (SQLite, retry backoff)
Gateway --MQTTS/mTLS (opportuniste)--> Backend cloud --> SMS / Email / Push
Gateway --HTTPS direct (fallback critique)--> API SMS provider
App <--HTTPS--> Pi (sur LAN)   |   App <--HTTPS/WSS--> Backend (hors LAN)
```

### Couches de sécurité (chaque brique = exigence, pas option)
1. Transport : tout le trafic sortant en TLS. MQTTS (8883) vers le broker cloud, HTTPS vers les API providers. Aucun port entrant exposé au WAN — le Pi n'ouvre QUE des connexions sortantes ; l'API locale écoute sur l'interface LAN uniquement.
2. Identité device : certificat client X.509 par appareil (mTLS vers le broker CLOUD, cf. flux
   `Gateway --MQTTS/mTLS--> Backend cloud` ci-dessus) = identité forte, révocable/rotative. Clé
   privée en permissions 0600, idéalement keyring OS ; provisioning par token d'enrôlement échangé
   contre le cert. Le broker Mosquitto LOCAL (C <-> Python) reste en TLS serveur + authentification
   par identifiants, sans certificat client — c'est ce que le firmware implémente aujourd'hui (cf.
   CDC §2.5) et cela ne change pas ; le mTLS reste réservé à la passerelle sortante vers le cloud,
   long terme.
3. Intégrité / chaîne de preuve : chaque alerte + média signé (cert device) + horodatage + numéro de séquence monotone + hash du média (champ `mediaHash` déjà présent dans l'entité Incident de l'app).
4. AuthN/Z :
   - Device -> backend : mTLS.
   - Utilisateur (app) -> backend : OIDC / JWT (access court + refresh), rôles (agent_securite, exploitant, admin — enum déjà dans `app/src/domain/entities/Utilisateur.ts`).
   - App -> Pi (LAN) : TLS + token SCOPÉ distinct du jeton cloud (l'app envoie aujourd'hui le même accessToken aux deux cibles — finding SECU de l'audit, à corriger des deux côtés).
5. Secrets : zéro secret en dur, hors git ; env / keyring ; rotation. Clés providers jamais sur le device en mode hybride (le fallback direct utilise un jeu de clés dédié, périmètre minimal).
6. RGPD : minimisation ; chiffrement au repos (SQLCipher) des données personnelles ; rétention + purge ; registre de consentement ; journal d'audit des messages sortants.
7. Anti-flood / fiabilité capteurs : seuil de sévérité + debounce + déduplication + rate-limit des alertes.
8. Télémétrie dev : logs structurés + métriques + heartbeat santé en MQTTS ; OTA signalé par le backend, le device PULL et vérifie la signature avant application.

### Contrat d'API locale v0 (NORMATIF — dérivé des adaptateurs HTTP de l'app, déjà codés)
Source : `app/src/infrastructure/http/*.ts` + `CapacitorConnectivityResolver.pingLan()`.
Le service Python DOIT exposer exactement ceci, sinon l'app casse. Comble le
[À COMPLÉTER] "contrat d'API locale" du CDC.

| Méthode | Chemin | Corps requête | Réponse |
|---------|--------|---------------|---------|
| GET | /health | — | 200 (sonde LAN, non authentifiée) |
| POST | /api/auth/login | {login, motDePasse} | Session |
| GET | /api/auth/me | — | Utilisateur ou null |
| GET | /api/lampadaires | — | Lampadaire[] |
| GET | /api/lampadaires/{id} | — | Lampadaire |
| POST | /api/lampadaires/{id}/commande | {commande: "allumer"\|"eteindre"\|"test"} | Lampadaire (état résultant) — LECTURE SEULE pour l'instant, voir note ci-dessous |
| GET | /api/devices/{deviceId}/capteurs | — | MesureCapteur[] |
| GET | /api/incidents | — | Incident[] |
| POST | /api/incidents/{id}/acquittement | — | Incident (acquitte: true) |

Conventions consommées par `HttpClient` :
- Auth : header `Authorization: Bearer <token>` ; erreurs par statut HTTP 401/403/404 (corps d'erreur non lu par l'app aujourd'hui) ; 204 = corps vide accepté.
- Schémas de payload = entités du domaine app (source de vérité : `app/src/domain/entities/`) :
  - Lampadaire {id, deviceId, nom, etat: "allume"|"eteint", derniereMaj: ISO 8601}
  - MesureCapteur {deviceId, type: "presence"|"distance"|"son"|"vibration", valeur: number, unite, horodatage: ISO 8601}
    (aujourd'hui seul `type: "presence"` est alimenté par le firmware livré, valeur booléenne
    dérivée de `detected`/`clear`, pas d'unité physique ; `distance` reste réservé à une éventuelle
    intégration future du capteur ultrason HC-SR04)
  - Incident {id, deviceId, type: "son_anormal"|"vibration"|"intrusion"|"autre", severite: "info"|"avertissement"|"critique", message, horodatage: ISO 8601, acquitte: bool, mediaHash?: string}
  - Session {utilisateur: {id, nom, role}, accessToken, refreshToken}
- MANQUE au contrat (à ajouter côté API ET app) : POST /api/auth/refresh {refreshToken} -> Session
  (l'app stocke le refreshToken mais n'a aucun flux de refresh — finding BUG de l'audit).
- LIMITATION `commande` : le firmware C n'a aucun abonnement MQTT (pas de
  `mosquitto_subscribe`/`mosquitto_message_callback_set` dans `mqtt_client.c`), donc aucune
  commande entrante n'est possible aujourd'hui. Le C ne bouge pas pour l'instant : Python peut
  exposer la route, mais elle n'a aucun effet matériel — réponse = état courant inchangé, dérivé du
  dernier message `motion` reçu, pas une erreur bloquante côté app. Cf. CDC §2.4, sens descendant
  `commands/#` non implémenté côté C, [À COMPLÉTER].

### Canal temps réel (à trancher au scaffold edge)
- Enveloppe DÉJÀ fixée par le port app `RealtimeGateway` : {type: "lampadaire"|"capteur"|"incident", payload: <entité correspondante>}.
- Transport [PROPOSITION à valider] : WSS `/ws` sur l'API locale (et le backend), auth par token en query ou premier message. Alternative : SSE (plus simple côté Python, unidirectionnel suffit pour la supervision).

### Convention de topics MQTT interne

**Existant (figé, le C ne bouge pas)** : `lumisafe/<lamppost_id>/motion`, payload texte brut
`detected`/`clear`, tracé à `Lumisafe_pir/src/mqtt_client.c`. Aucun autre topic n'est publié ;
aucun topic n'est souscrit côté C.

**Cible future (hors périmètre actuel)** : `lumisafe/<device_id>/sensor/<type>` ·
`lumisafe/<device_id>/lamp/state` · `lumisafe/<device_id>/alert/incident` ·
`lumisafe/<device_id>/telemetry/health`, payloads JSON alignés sur les entités ci-dessus. Évolution
possible du firmware, explicitement non engagée — à reprendre seulement si le C évolue un jour.

Tant que cette cible n'est pas atteinte, c'est le futur service Python (`bus.py`) qui traduit le
texte brut `motion` vers le modèle interne (MesureCapteur/Lampadaire), pas le bus MQTT lui-même.

### Schéma outbox [PROPOSITION à valider]
```sql
CREATE TABLE outbox (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  topic         TEXT NOT NULL,           -- topic source interne
  payload       TEXT NOT NULL,           -- JSON signé (signature + seq + mediaHash)
  severite      TEXT NOT NULL,           -- info|avertissement|critique (priorité de flush)
  created_at    TEXT NOT NULL,           -- ISO 8601
  attempts      INTEGER NOT NULL DEFAULT 0,
  next_retry_at TEXT,                    -- backoff exponentiel plafonné (ex. 2^n s, max 15 min)
  status        TEXT NOT NULL DEFAULT 'pending'  -- pending|sent|failed
);
```
Flush : critiques d'abord, puis FIFO ; `failed` après N tentatives -> fallback direct si critique.

### Arborescence edge Python [PROPOSITION à valider]
```
edge/
  gateway/
    main.py            boucle : subscribe bus -> dispatcher -> outbox -> flush
    bus.py             abstraction MQTT interne (paho-mqtt) ; traduit aussi le topic `motion`
                       texte brut du firmware actuel vers le modèle interne (couche d'adaptation,
                       cf. Convention de topics MQTT interne)
    outbox.py          store-and-forward SQLite + retry backoff
    dispatcher.py      seuil sévérité + debounce + dédup + rate-limit (§7)
    channels/
      base.py          interface commune Channel.send(message) -> Result
      sms.py  email.py  push.py  telemetry.py
    security/
      identity.py      cert/clé device, contexte mTLS
      signing.py       signature payload + séquence monotone + hash média
  api/                 service API locale (contrat v0 ci-dessus) — framework à valider (FastAPI pressenti)
  tests/
```
Interfaces d'abord (ports/ABC), implémentations mockées, comme pour l'app.

### Composant cloud (long terme)
Broker mTLS (Mosquitto/EMQX), API d'ingestion, relais providers (SMS/email/push), API applicative
(MÊME contrat v0 que l'API locale pour que `HttpClient` bascule sans re-mapper), service d'auth
(Keycloak/Auth0/custom), stockage chiffré.

---

## Partie 2 — Contexte projet : FAIT
CONTEXT.md, SESSION.md, DECISIONS.md créés à la racine ; décisions loggées.

---

## Partie 3 — App mobile clean archi : SCAFFOLD FAIT, reste-à-faire ci-dessous

Réalisé (vérifié : vue-tsc 0 erreur, Vitest 1/1, vite build OK ; audit complet 54 fichiers) :
- Couches domain (5 entités, 8 ports, 6 use cases) / application (4 stores Pinia) /
  infrastructure (adaptateurs HTTP + Capacitor + mocks) / presentation (5 pages, router, guard).
- DI dans `shared/di.ts`, bascule mock/HTTP par `VITE_USE_MOCKS`.
- Result<T> + AppError, ConnectivityResolver LAN-first.

Reste-à-faire (priorisé — issu de l'audit `revue/audit-20260709-0753.html`) :
1. [BUG CRITIQUE] Restauration de session avant le premier `router.isReady()` : aujourd'hui la
   garde s'exécute avant `auth.restaurer()` -> toujours renvoyé sur /login au démarrage.
2. RealtimeGateway WebSocket/SSE réel (enveloppe déjà fixée) + ingestion des événements
   `lampadaire` et `capteur` dans les stores (seul `incident` est branché).
3. Flux refresh token + traitement global du 401 (redirection login).
4. Stockage réellement sécurisé : remplacer @capacitor/preferences par Keychain/Keystore
   (plugin secure storage), interface SecureStore inchangée.
5. Câbler NotificationService dans le DI + requestPermission au démarrage natif + garde de
   type complète sur le payload push.
6. Jeton scopé App->Pi distinct du jeton cloud (dépend du contrat v0 côté edge).
7. Gating UI par rôle (agent_securite / exploitant / admin) sur /commandes.
8. Ergonomie/robustesse : navigation vers /commandes (page injoignable), timeout sur
   HttpClient.request, cache de la Connectivite (ping LAN 1,5 s payé à chaque requête),
   rechargement capteurs sur changement de device (onIonViewWillEnter), bouton logout.
9. Hors ligne : cache du dernier état connu + file de commandes à rejouer (non commencé).

---

## Vérification (end-to-end)

Communication externe :
- Mosquitto local, publier `detected`/`clear` sur le topic RÉEL `lumisafe/lamppost1/motion` et
  vérifier que le service edge le traduit en `MesureCapteur{type: presence}` + mise à jour de
  `Lampadaire.etat`, sans supposer un topic JSON qui n'existe pas côté C.
- Une fois cette traduction validée : publier une fausse alerte sur `lumisafe/dev1/alert/incident`
  (topic CIBLE future, cf. Convention de topics) ; vérifier enfilage outbox + livraison à un
  provider mock (MailHog / stub SMS) en TLS.
- Couper le réseau -> store-and-forward + retry backoff ; rétablir -> livraison, critiques d'abord.
- Payload signé (signature + séquence + hash média) ; rejet d'un message altéré ou séquence rejouée.
- mTLS : connexion refusée sans cert device valide.
- Contrat v0 : brancher l'app réelle (VITE_USE_MOCKS=false, VITE_LAN_API_URL vers le Pi de dev)
  et dérouler login -> dashboard -> acquittement SANS toucher au code app. `commande` : vérifier
  que la route répond sans erreur et renvoie l'état inchangé (lecture seule tant que le C n'écoute
  pas de canal de commande), pas un allumage/extinction réel.

App :
- `ionic serve` mocks ON : démarrage avec session stockée -> arrivée sur /dashboard (pas /login) — valide le fix n°1.
- Bascule LAN/cloud via ConnectivityResolver (couper le LAN pendant l'usage).
- Incident simulé -> push + apparition liste + acquittement ; token absent de localStorage.
- vue-tsc, Vitest, build verts (déjà le cas — non-régression).

---

## Ordre d'exécution
1. FAIT — /context-update + log meta.
2. EN COURS — CDC : les 14 [À COMPLÉTER] ; le contrat v0 ci-dessus en résout un (API locale).
3. PROCHAIN — Scaffold repo edge Python (arborescence ci-dessus, interfaces d'abord, contrat v0 normatif).
4. Puis reste-à-faire app dans l'ordre de la Partie 3 (le n°1 est un fix court, faisable à tout moment).
5. Backend cloud en dernier (même contrat v0, interfaces posées à l'étape 3).
