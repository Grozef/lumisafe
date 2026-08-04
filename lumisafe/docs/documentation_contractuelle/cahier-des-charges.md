<!-- Trame figée — CDC complet (fonctionnel + technique). Document en 2 parties. Partie 1 = sections de trame-public.md (langage métier). Partie 2 = sections de trame-tech.md (tracées au code en rétro). Ne pas ajouter ni retirer de section. Tout champ non dérivable d'une source reste [À COMPLÉTER]. -->

# Cahier des charges — LumiSafe

| | |
|---|---|
| Projet | LumiSafe — éclairage public intelligent et sécurisé (slide 1) |
| Commanditaire | IT-Akademy |
| Équipe projet | Team-Rocket (slide 18) |
| Version | 1.2 |
| Date | 2026-08-04 |

# Partie 1 — Fonctionnel

## 1.1 Contexte

L'éclairage public représente 37 % de la facture d'électricité d'une commune (source ADEME, slide 2). Une part importante de cette dépense est perdue : de nombreux lampadaires restent allumés toute la nuit alors que personne ne passe (slide 2).

Deux problèmes s'ajoutent au gaspillage énergétique (slide 2) :
- Insécurité : les rues mal éclairées la nuit inquiètent les habitants et rendent les déplacements moins sûrs.
- Vandalisme : dégradations fréquentes du mobilier urbain, avec peu de moyens d'identifier les responsables.

LumiSafe répond à ces trois enjeux avec un lampadaire qui s'allume à l'approche, surveille quand c'est nécessaire, et alerte en cas de problème (slide 3).

## 1.2 Objectifs

- Réduire la consommation d'énergie en n'éclairant que quand c'est utile : cible de -30 % d'énergie sur les zones équipées (slide 5).
- Renforcer la sécurité des rues par un éclairage réactif à la présence (slides 3, 4).
- Détecter et dissuader le vandalisme via surveillance conditionnelle et alerte (slides 6, 7).
- Démontrer le concept par un prototype fonctionnel en 3 semaines — objectif pédagogique, pas un produit commercial fini (slide 17).

## 1.3 Périmètre

### Inclus

MVP livré à 2 semaines (slide 13) :
- Détection de présence via capteur de distance (capteur PIR en version livrée, voir § 1.5).
- Allumage / extinction automatique de la lampe.
- Communication fonctionnelle entre le module C/C++ et le module Python.
- API locale pour superviser et tester le système.

Fonctionnalités bonus visées en semaine 3, si le temps le permet (slide 14) :
- Activation de la caméra sur seuil de décibels ou vibration anormale.
- Alerte temps réel dès qu'un incident est détecté.
- Ébauche de reconnaissance faciale (comparaison avec une base locale).
- Maquette de facturation (simulation du flux Stripe, sans paiement réel en démo).

Application mobile de supervision Ionic/Capacitor consommant l'API locale (source : demande utilisateur ; non décrite dans la présentation) :
- Visualiser en temps réel l'état de chaque lampadaire : allumé / éteint (dérivé de slides 5, 13).
- Consulter les mesures des capteurs : présence / distance, et si activés son et vibration (dérivé de slides 5, 6).
- Recevoir les alertes d'incident par notification mobile — l'application est l'un des canaux d'alerte prévus (slide 7).
- Déclencher des commandes et des tests manuels (allumage forcé, extinction, scénario de test) via l'API locale (dérivé de slide 13). NON LIVRÉ au 2026-08-04 : le module C pilote sa LED en local et ne s'abonne à aucun canal de commande (décision d'archi, voir § 2.4) ; l'API locale n'expose aucune route d'écriture. L'écran existe et signale la fonction comme indisponible.
- Écrans de l'application (tracés au code, app/src/presentation/pages) : Connexion, Supervision (tableau de bord de l'état des lampadaires), Détail capteurs, Alertes, Commandes de test. Contrat d'API consommé : voir § 2.4. Maquettes graphiques : [À COMPLÉTER].

### Exclu

- Déploiement réel de la reconnaissance faciale et de la facturation sans cadre légal validé (consentement, RGPD) — présenté uniquement comme vision produit long terme, hors périmètre du prototype (slide 8).
- Caméra, reconnaissance faciale et facturation sont volontairement absentes du MVP 2 semaines (slide 13).
- Livraison d'un produit commercial fini : l'objectif des 3 semaines est de démontrer le concept (slide 17).

## 1.4 Acteurs et rôles

| Acteur | Rôle / responsabilité |
|--------|------------------------|
| Passant / usager de la rue | Déclenche l'éclairage par sa présence ; bénéficiaire de la sécurité (slides 4, 5) |
| Responsable / agent de sécurité | Destinataire des alertes en cas d'acte suspect ; intervient et supervise (slide 7) |
| Exploitant (commune, copropriété, gestionnaire de site) | Déploie et exploite le système ; suit économies et incidents (slides 10, 11) |
| Superviseur technique | Utilise l'API locale et l'application pour tester et piloter le système (slide 13) |

Cibles commerciales (slide 10) : communes et mairies, copropriétés et résidences, parkings et zones commerciales, campus et entreprises.

## 1.5 Parcours et fonctionnalités

Principe de fonctionnement en 4 temps (slide 4) :

1. Détection — un capteur repère une personne ou une voiture qui approche.
2. Allumage — la lumière s'allume, puis s'éteint après le passage.
3. Surveillance — un bruit ou un choc anormal déclenche la caméra.
4. Réaction — alerte immédiate, et à terme identification puis facturation.

Fonctionnalité 1 — Éclairage automatique (slide 5) :
- Un capteur détecte ce qui approche. Version livrée : capteur de mouvement PIR HC-SR501, présence
  en tout-ou-rien, sans mesure de distance (tracé au code, dépôt Lumisafe_pir, include/config.h).
  Le capteur de distance ultrason HC-SR04 reste la cible pour obtenir une mesure de distance
  exploitable (slides 5, 16).
- La lampe s'allume automatiquement, sans intervention.
- Elle s'éteint dès que le capteur revient au repos, sans temporisation : la lampe suit l'état du
  capteur (tracé au code, dépôt Lumisafe_pir, src/main.c:47-51).

Fonctionnalité 2 — Caméra conditionnelle (slide 6, bonus semaine 3) :
- Reste éteinte en usage normal, aucune surveillance permanente.
- S'active sur un seuil de décibels anormal (cri, bruit de casse).
- Peut aussi s'activer sur une vibration détectée (choc, impact).
- L'enregistrement sert de preuve en cas de dégradation.
- Le déclencheur exact (son et/ou vibration) dépendra des capteurs disponibles.

Fonctionnalité 3 — Alerte immédiate (slide 7, bonus semaine 3) :
- Dès qu'un acte suspect est détecté, une notification part vers le responsable ou l'agent de sécurité.
- Objectif : réduire le temps de réaction et décourager les récidives.
- Canal (SMS, email, application) à définir selon le client final : [À COMPLÉTER].

Fonctionnalité 4 — Reconnaissance faciale et facturation (slide 8, vision long terme, hors périmètre prototype) :
- En cas de vandalisme, le visage capturé est comparé à une base locale.
- Si la personne est déjà connue, une facture peut être générée et envoyée automatiquement.

## 1.6 Livrables

- Prototype matériel LumiSafe sur Raspberry Pi 5 avec capteurs et éclairage simulé (slides 9, 16).
- Module C/C++ de pilotage matériel (GPIO) (slide 9). Livré : dépôt Lumisafe_pir — lecture du
  capteur PIR, commande de la LED et publication de l'état de détection sur MQTT (interfaces en
  include/*.h, implémentations en src/*.c, build par Makefile).
- Module Python : logique, API locale, base de données, alertes (slide 9). Livré : dépôt
  lumisafe_python — service MQTT (main.py + lumisafe/) portant la logique métier mouvement et
  vandalisme, historique SQLite, capture caméra ; API REST FastAPI en process séparé (api/).
- API locale de supervision et de test (slide 13). Livrée en LECTURE SEULE : quatre routes de
  consultation, aucune route d'écriture (voir § 2.4).
- Application mobile de supervision Ionic/Capacitor : suivi d'état des lampadaires, consultation des capteurs, réception des alertes, commandes de test via l'API locale (source : demande utilisateur ; slides 5, 6, 7, 13). Portage cible (Android / iOS) et périmètre précis : [À COMPLÉTER].
- Fonctionnalités bonus de semaine 3 si le temps le permet (slide 14).
- Présentation et rendu final en fin de semaine 3 (slide 15).

## 1.7 Planning et budget

Planning sur 3 semaines (slide 15) :

| Semaine | Contenu |
|---------|---------|
| Semaine 1 | Mise en place capteur + GPIO en C ; premiers échanges C <-> Python |
| Semaine 2 | API Python + logique d'allumage ; MVP complet et testé |
| Semaine 3 | Fonctionnalités bonus (caméra, alerte...) ; préparation de la présentation finale |

Présentation et rendu final : fin de semaine 3 (slide 15).

| | |
|---|---|
| Échéances | MVP à 2 semaines (slide 13) ; rendu final fin de semaine 3 (slide 15) |
| Budget | Composants à ajouter hors kit Freenove : objectif < 50 EUR (slide 16). Coût global du projet : [À COMPLÉTER] |

# Partie 2 — Technique

## 2.1 Architecture

Système embarqué sur Raspberry Pi 5, le petit ordinateur qui fait tourner les deux mondes (slide 9). Deux programmes découplés :

- Module C/C++ : pilote les capteurs et la lumière (GPIO), au plus près du matériel (slide 9).
  Version livrée (dépôt Lumisafe_pir) : boucle de scrutation du capteur toutes les 200 ms, commande
  de la LED et publication de l'état de détection sur MQTT ; le module ne porte aucune règle métier
  et ignore tout du reste du système.
- Module Python : gère la logique, l'API locale, la base de données et les alertes (slide 9).
  Version livrée (dépôt lumisafe_python) : deux process indépendants. Le service MQTT (main.py)
  s'abonne au bus, applique la logique métier, historise en SQLite et déclenche la caméra ;
  l'API REST (api/) lit cette même base et l'expose en HTTP, sans jamais toucher au bus ni à la
  caméra. Les couches sont séparées — domaine (motion_handler.py, vandalism_handler.py) sans
  dépendance à MQTT ni au matériel, infrastructure (mqtt_client.py, camera_controller.py,
  event_store.py) isolant les dépendances externes.

Le module C est AUTONOME : il pilote sa LED directement depuis la lecture du capteur et ne
s'abonne à aucun canal de commande. Le module Python observe et historise, il ne pilote pas
l'éclairage (décision d'archi du 2026-08-04, voir § 2.4).

Les deux programmes ne s'appellent jamais directement : ils échangent des messages via un bus de messagerie interne MQTT, comme deux services reliés par un canal partagé (slide 9).

Le système fonctionne en local : opérationnel même sans connexion internet permanente (slide 12).

L'application mobile Ionic/Capacitor est un client de l'API locale exposée par le module Python : elle interroge le système sur le réseau local et reçoit les alertes émises par le module Python (dérivé de slides 9, 13, 7). Elle ne dialogue pas directement avec le matériel ni avec le bus MQTT : tout passe par l'API locale. Adressage réseau (IP locale / mDNS), transport des notifications (push Capacitor, WebSocket ou polling) et comportement hors ligne : [À COMPLÉTER].

## 2.2 Stack et dépendances

- C/C++ : pilotage matériel et GPIO (slides 1, 9). Bibliothèques du module livré (dépôt Lumisafe_pir,
  Makefile) : libgpiod pour les GPIO (wiringPi étant obsolète sur Pi 5) et libmosquitto pour le client
  MQTT ; compilation gcc en `-Wall -Wextra -O2`. Paquets à installer sur le Raspberry Pi OS :
  `build-essential`, `libgpiod-dev`, `gpiod`, `libmosquitto-dev`, `mosquitto`, `mosquitto-clients`.
  Exécution en root requise pour l'accès direct aux GPIO ; démarrage automatique possible via une
  unité systemd.
- Python : logique applicative, API locale, base de données, alertes (slide 9). Dépendances du
  module livré (dépôt lumisafe_python, requirements.txt) : `paho-mqtt==1.6.1` (client MQTT, figé
  en 1.x — la 2.x change la signature des callbacks), `fastapi==0.115.6` et
  `uvicorn[standard]==0.32.1` pour l'API REST. `picamera2` n'est volontairement pas dans
  requirements.txt : il dépend de libcamera et s'installe par `apt` sur le Pi uniquement ; en son
  absence le service bascule automatiquement sur une caméra simulée.
- MQTT : bus de communication inter-processus entre C/C++ et Python (slide 9).
- SQLite : base locale. Usage livré : historique des événements mouvement et vandalisme, écrit par
  le service MQTT et lu par l'API REST (dépôt lumisafe_python, lumisafe/event_store.py). Usage
  vision long terme : comparaison faciale (slide 8).
- Stripe : facturation automatique, vision long terme / maquette en démo (slides 8, 14).
- Ionic / Capacitor : application mobile de supervision (source : demande utilisateur). Capacitor assure l'accès aux fonctions natives, notamment les notifications d'alerte. Framework UI : Vue 3 (Composition API, script setup, TypeScript), avec Ionic 8 pour les composants et Pinia 2 pour l'état ; architecture en couches (domain / application / infrastructure / presentation). Plugins Capacitor utilisés : App, Network, Preferences, Push Notifications. Versions (app/package.json) : Vue ^3.4, @ionic/vue ^8.0, @capacitor/core ^6.0, Pinia ^2.1, Vite ^5.2, TypeScript ^5.4.

Matériel (slide 16) :

| Catégorie | Composants |
|-----------|------------|
| Carte et alimentation | Raspberry Pi 5 ; alimentation officielle USB-C 27 W ; carte microSD 32 Go ou plus ; boîtier de protection (optionnel) |
| Déjà dans le kit Freenove | Breadboard + jumpers M-M / M-F / F-F ; résistances assorties ; capteur ultrason HC-SR04 (présence) ; LED / bande LED (simule le lampadaire) ; boutons poussoir ; buzzer |
| À ajouter (< 50 EUR) | Capteur de mouvement PIR type HC-SR501 (détection de présence du module livré) ; capteur sonore / micro type KY-038 (décibels) ; capteur de vibration type SW-420 ; module caméra (Pi Camera / Freenove Camera) ; câbles de rallonge si besoin |

Câblage du module livré (dépôt Lumisafe_pir, README.md § 1 et include/config.h) : PIR HC-SR501 alimenté en 5 V, sortie OUT sur GPIO27 ; LED sur GPIO17 via résistance 220 Ω, cathode à la masse. La lampe est commandée directement par le GPIO, sans module relais. Le numéro de `gpiochip` (`gpiochip4` par défaut sur Raspberry Pi OS Bookworm / Pi 5) est à vérifier avec `gpioinfo` selon la version de l'OS.

## 2.3 Modèle de données

Base locale SQLite (slide 8).

Schéma livré, tracé au code (dépôt lumisafe_python, lumisafe/event_store.py) — table unique
`events`, un enregistrement par décision métier :

| Colonne | Type | Rôle |
|---------|------|------|
| id | INTEGER, clé primaire auto-incrémentée | Identifiant de l'événement |
| created_at | TEXT | Horodatage ISO 8601 en UTC |
| lamppost_id | TEXT | Lampadaire concerné (`lamppost1` par défaut) |
| event_type | TEXT | `motion` ou `vandalism` |
| detail | TEXT, nullable | Libellé lisible, ex. `son 72.4dB`, `choc 1.8g` ; renseigné pour `vandalism` |
| light_on | INTEGER 0/1, nullable | État de l'éclairage ; renseigné pour `motion` |
| alert_active | INTEGER 0/1, nullable | Alerte en cours ; renseigné pour `vandalism` |
| photo_path | TEXT, nullable | Chemin de la capture associée, si prise |

Index sur `created_at` et sur `event_type`. Un enregistrement n'est écrit que sur changement
d'état, jamais à chaque lecture de capteur.

Schémas de la vision long terme (base de visages, données de facturation — slides 8, 14) :
[À COMPLÉTER].

## 2.4 API et intégrations

| Endpoint / service | Méthode | Rôle | Source |
|--------------------|---------|------|--------|
| API locale de supervision | REST / HTTPS (GET, POST) | Superviser et tester le système (allumage, état des capteurs) | slide 13 |
| Bus MQTT interne (broker Mosquitto local, TLS port 8883) | Publish / Subscribe | Échange de messages entre module C/C++ et module Python | slide 9 ; tracé au code, dépôt Lumisafe_pir |
| Canal d'alerte (SMS / email / application) | [À COMPLÉTER] | Notifier le responsable ou l'agent de sécurité en cas d'incident | slide 7 |
| Stripe | [À COMPLÉTER] | Génération et envoi de facture (vision long terme / maquette) | slides 8, 14 |

Contrat MQTT publié par le module C, tracé au code (dépôt Lumisafe_pir, include/config.h et src/mqtt_client.c).

| Topic | Sens | Charge utile | QoS / retain |
|-------|------|--------------|--------------|
| `lumisafe/<lamppost_id>/motion` (`lamppost1` par défaut) | module C -> module Python | `detected` à la détection, `clear` au retour au repos | QoS 1, retain false |

Publication uniquement sur changement d'état, pas à chaque scrutation (src/main.c:47-51). Identifiant de client MQTT `lumisafe-sensor-c`, authentifié sous le compte `sensor_client`.

Sens descendant (module Python vers module C) : ABANDONNÉ par décision du 2026-08-04. Le module C
reste autonome et ne s'abonne à aucun topic ; la publication d'une commande d'éclairage a été
retirée côté Python, elle n'avait aucun consommateur. L'ACL Mosquitto autorisant le client Python
en écriture sur `lumisafe/<lamppost_id>/commands/#` reste en place et sert au seul topic d'alerte
ci-dessous.

Contrat MQTT publié par le module Python, tracé au code (dépôt lumisafe_python, lumisafe/config.py
et lumisafe/mqtt_client.py).

| Topic | Sens | Charge utile | QoS / retain |
|-------|------|--------------|--------------|
| `lumisafe/<lamppost_id>/commands/alert` | module Python -> consommateur d'alerte | `on` au franchissement de seuil, `off` au retour sous les seuils | QoS 1, retain false |

Contrat MQTT attendu des capteurs de vandalisme, proposé et non encore implémenté côté C (dépôt
lumisafe_python, CONTRACT_CAPTEURS.md) : `lumisafe/<lamppost_id>/sound` (niveau en dB) et
`lumisafe/<lamppost_id>/vibration` (accélération en g), charge utile en nombre texte brut, fréquence
suggérée 2 à 5 Hz. Le seuillage vit côté Python (`SOUND_THRESHOLD_DB = 70.0`,
`VIBRATION_THRESHOLD_G = 1.5`) pour être ajustable sans recompiler le module C. Validation par le
responsable du module C : [À COMPLÉTER].

Routes de l'API locale, tracées au code du service (dépôt lumisafe_python, api/main.py et
api/schemas.py). Authentification par clé statique dans l'en-tête `X-API-Key` — il n'existe ni
comptes utilisateurs ni jetons. Erreurs signalées par le statut HTTP, vérifiées contre un service
lancé en local : 422 si l'en-tête est absent (validation FastAPI avant le contrôle de la clé),
401 si la clé est invalide, 404 introuvable, 500 si la clé n'est pas configurée côté serveur.

| Méthode | Route | Paramètres | Réponse |
|---------|-------|------------|---------|
| GET | /health | — | 200 `{ status }` — sonde de présence sur le LAN, non authentifiée |
| GET | /status | — | StatusResponse |
| GET | /events | `event_type` (`motion` \| `vandalism`, optionnel), `limit` (1-500, défaut 50) | EventListResponse |
| GET | /events/latest | — | EventOut, ou 404 si aucun événement |

Schémas des entités échangées (tracés à lumisafe_python/api/schemas.py) :
- StatusResponse { lamppost_id, light_on, alert_active, last_motion_at, last_vandalism_at }
- EventOut { id, created_at (ISO 8601 UTC), lamppost_id, event_type : "motion" \| "vandalism", detail, light_on, alert_active, photo_path }. `light_on` n'est renseigné que pour `motion`, `detail` et `alert_active` que pour `vandalism` ; les autres valent null.
- EventListResponse { count, events : EventOut[] }

L'application consomme ce contrat via un client unique (app/src/infrastructure/http/HttpClient.ts)
et transpose ces réponses vers ses propres entités de domaine (Lampadaire, Incident) :
- Lampadaire { id, deviceId, nom, etat : "allume" \| "eteint", derniereMaj (ISO 8601) } — construit depuis `/status` ; l'API ne supervisant qu'un lampadaire, la liste en contient toujours un seul.
- Incident { id, deviceId, type : "son_anormal" \| "vibration" \| "intrusion" \| "autre", severite, message, horodatage (ISO 8601), acquitte, mediaHash (optionnel) } — construit depuis `/events?event_type=vandalism` ; `type` est déduit du préfixe de `detail`, `acquitte` vaut toujours faux car l'API ne conserve pas cet état.

Fonctions de l'application sans route correspondante, signalées à l'utilisateur comme indisponibles
plutôt que simulées : piloter un lampadaire (le module C est autonome), acquitter un incident
(aucune route d'écriture, état non stocké), consulter les mesures de capteurs (aucune route ne les
expose).

Sécurité de la clé API : elle est saisie à l'écran de connexion et rangée dans le stockage sécurisé
de l'appareil. Elle ne doit jamais passer par une variable de configuration du bundle (préfixe
`VITE_`) : ces variables sont inlinées en clair dans le JavaScript livré et seraient lisibles par
quiconque ouvre l'application.

Non couvert à ce jour : le canal temps réel (WebSocket ou SSE, enveloppe { type, payload }) —
l'API n'en expose aucun, l'application n'émet donc aucun événement poussé : [À COMPLÉTER]. Origines
autorisées en CORS côté API : ouvertes à `*` en développement, à restreindre à l'origine réelle du
tableau de bord : [À COMPLÉTER].

## 2.5 Contraintes de performance et de sécurité

- Cible énergétique : -30 % d'énergie sur les zones équipées (slide 5).
- Réactivité : la lampe s'allume automatiquement à la détection et s'éteint dès le retour au repos du capteur, sans temporisation (slide 5 ; tracé au code, dépôt Lumisafe_pir, src/main.c:47-51). Période de scrutation du capteur : 200 ms.
- Alerte : réduire le temps de réaction en notifiant immédiatement l'incident (slide 7).
- Sécurisation du bus MQTT (tracé au code, dépôt Lumisafe_pir, src/mqtt_client.c ; procédure dans son README.md § 4) : accès anonyme interdit côté broker (`allow_anonymous false`), authentification par identifiants, chiffrement TLS sur le port 8883 avec vérification du certificat CA par le client — le port 1883 en clair n'est pas utilisé. Cloisonnement par ACL : le client capteur ne peut qu'écrire sur son propre topic de détection, le client Python lit `lumisafe/<lamppost_id>/#` et écrit sur les topics de commande. Restriction complémentaire recommandée : pare-feu limitant le port 8883 à la boucle locale.
- Secret du client capteur : le mot de passe MQTT est un littéral dans include/config.h (valeur d'exemple `CHANGE_ME_MOT_DE_PASSE_FORT`), donc versionné avec le code. Externalisation hors des sources avant tout usage au-delà du prototype : [À COMPLÉTER]. Le module Python a résolu ce point de son côté en lisant le secret dans la variable d'environnement `LUMISAFE_MQTT_PASSWORD` (lumisafe/config.py).
- Clé de l'API locale : lue côté serveur dans la variable d'environnement `LUMISAFE_API_KEY`, jamais dans les sources ; comparaison à temps constant (`secrets.compare_digest`) et refus bruyant si la clé n'est pas configurée. Côté application, la clé est saisie à la connexion et rangée dans le stockage sécurisé de l'appareil, jamais embarquée dans le bundle livré.
- Limite connue du stockage applicatif : l'implémentation actuelle du stockage sécurisé s'appuie sur `@capacitor/preferences`, qui n'est pas chiffré. Remplacement par un plugin Keychain / Keystore avant tout usage au-delà du prototype : [À COMPLÉTER].
- Robustesse du lien MQTT côté C : le code de retour de la boucle réseau n'est pas testé et aucune reconnexion n'est tentée (dépôt Lumisafe_pir, src/mqtt_client.c) ; une coupure du broker interrompt silencieusement la publication jusqu'au redémarrage du service : [À COMPLÉTER].
- Respect de la vie privée : la caméra ne filme que si nécessaire, jamais de surveillance permanente (slides 6, 12).
- Cadre légal RGPD : caméra, reconnaissance faciale et facturation impliquent des données sensibles ; un cadre légal réel (consentement, RGPD) devra être validé avant tout usage hors prototype (slides 8, 17).
- Fiabilité des capteurs : un capteur bon marché peut générer de faux positifs (animal, vent sur un objet) ; calibrage nécessaire (slide 17).

## 2.6 Exigences non-fonctionnelles

- Modularité : chaque fonctionnalité s'active indépendamment des autres (slide 12).
- Coût maîtrisé : composants standards, pas de matériel propriétaire (slide 12).
- Fonctionnement local : opérationnel même sans connexion internet permanente (slide 12).
- Découplage des modules : communication uniquement via MQTT, aucun appel direct entre C/C++ et Python (slide 9).
- Déploiement progressif : commencer par l'éclairage intelligent seul, puis proposer caméra et alertes en option (slide 11).

## 2.7 Besoins fonctionnels (vue technique)

1. Mesurer la présence via un capteur piloté en C/C++ sur le GPIO (source : slides 5, 9, 16). Implémenté avec un PIR HC-SR501 en entrée sur GPIO27, scruté toutes les 200 ms, présence en tout-ou-rien (tracé au code, dépôt Lumisafe_pir, src/gpio_sensor.c) ; le capteur de distance ultrason HC-SR04 reste la cible pour disposer d'une mesure de distance.
2. Commander l'allumage / extinction de la lampe selon la présence, sans temporisation d'extinction (source : slide 5 ; tracé au code, dépôt Lumisafe_pir, src/led_actuator.c et src/main.c:47-51). LED commandée directement sur GPIO17 via résistance, sans module relais ; extinction forcée à l'arrêt du programme (SIGINT / SIGTERM).
3. Faire communiquer le module C/C++ et le module Python via le bus MQTT (source : slide 9). Sens montant livré : publication de `detected` / `clear` sur `lumisafe/<lamppost_id>/motion` en TLS authentifié (tracé au code, dépôt Lumisafe_pir, src/mqtt_client.c), consommée par le service Python (dépôt lumisafe_python, lumisafe/mqtt_client.py). Sens descendant abandonné par décision du 2026-08-04 : le module C reste autonome (voir § 2.4).
4. Exposer une API locale Python pour superviser le système (source : slide 13). Livré en lecture seule : quatre routes de consultation exposées par FastAPI (dépôt lumisafe_python, api/main.py). Le volet « tester / piloter » de la slide 13 n'est pas livré, faute de canal de commande côté C.
5. Activer la caméra sur seuil de décibels (KY-038) ou vibration (SW-420) — bonus semaine 3 (source : slides 6, 14, 16).
6. Émettre une alerte temps réel vers le responsable dès la détection d'un incident — bonus semaine 3 (source : slides 7, 14).
7. Comparer un visage capturé à une base locale SQLite — ébauche, vision long terme (source : slides 8, 14).
8. Simuler la génération de facture via Stripe — maquette sans paiement réel — bonus semaine 3 (source : slides 8, 14).
9. Superviser le système depuis une application mobile Ionic/Capacitor cliente de l'API locale : affichage de l'état des lampadaires et des capteurs, réception des alertes par notification, déclenchement de commandes de test (source : demande utilisateur ; slides 5, 6, 7, 13). Écrans : Connexion, Supervision, Détail capteurs, Alertes, Commandes de test ; contrat d'API détaillé au § 2.4. Livré face à l'API réelle : état du lampadaire et liste des incidents. Non livré faute de route correspondante : mesures de capteurs, acquittement d'incident, commandes de test — l'application les signale comme indisponibles. Maquettes : [À COMPLÉTER].

# Critères d'acceptation

- [ ] La lampe s'allume automatiquement à l'approche d'une personne ou d'un véhicule, sans intervention (slides 4, 5).
- [ ] La lampe s'éteint dès que le capteur revient au repos (slide 5 ; tracé au code, dépôt Lumisafe_pir, src/main.c).
- [ ] Le module C/C++ et le module Python échangent leurs messages via MQTT, sans appel direct (slide 9).
- [ ] Le broker MQTT refuse l'accès anonyme et n'accepte que des connexions TLS authentifiées, avec ACL par topic (tracé au code, dépôt Lumisafe_pir, src/mqtt_client.c et README.md § 4).
- [ ] L'API locale permet de superviser le système (slide 13). Le volet « tester / piloter » est écarté tant que le module C reste autonome (décision du 2026-08-04, § 2.4).
- [ ] Le MVP est complet et testé à la fin de la semaine 2 (slides 13, 15).
- [ ] La caméra reste éteinte en usage normal et ne s'active que sur seuil de décibels ou vibration (slide 6, bonus).
- [ ] Une alerte part vers le responsable dès qu'un incident est détecté (slide 7, bonus).
- [ ] Le système reste opérationnel sans connexion internet permanente (slide 12).
