# DECISIONS — Journal des choix importants
# projet_lumisafe (LumiSafe)

> Ce fichier trace les décisions techniques significatives et leurs justifications.
> But : ne pas re-débattre des mêmes sujets à chaque session.
> Format : date → contexte → décision → raison → alternatives rejetées.

---

## 2026-08-04 — Le CDC est versionné pour ce projet (révocation d'une règle permanente)

Contexte : la règle du générateur de CDC impose « tout CDC généré est gitignoré, jamais committé ».
Or le CDC est le seul document qui décrive le contrat entre les trois modules, et Cédric et Thélia
n'y ont aucun accès : leurs dépôts ne le contiennent pas et il n'existait que sur le poste de
François.

Décision : la règle est RÉVOQUÉE pour ce projet. Le CDC (`.md` et `.html`) est versionné dans le
dépôt qui porte l'application et la documentation, donc lisible par toute l'équipe.

Raison : un contrat que les parties prenantes ne peuvent pas lire ne remplit pas son rôle. Le motif
d'origine de la règle (éviter de committer des livrables générés, volumineux et régénérables) pèse
moins que le coût déjà constaté d'un contrat invisible — l'application s'était branchée sur une API
imaginaire pendant des semaines.

Alternatives rejetées :
- Extraire un document d'interfaces réduit — rejetée : deux documents à maintenir, donc deux
  documents qui divergent.
- Diffuser le `.html` hors git — rejetée : aucune trace de version, aucun diff, aucune autorité.

Portée : ce projet uniquement. La règle reste valable ailleurs.

Impact : le CDC n'est pas listé dans le `.gitignore` du nouveau dépôt. Après chaque régénération,
il doit être recommité comme n'importe quelle source.

---

## 2026-08-04 — Le C reste autonome ; clé API saisie au login ; pas de routes d'écriture

Contexte : l'arrivée du repo `lumisafe_python` (Thélia) a révélé trois ruptures d'articulation.
(1) Le Python publie `commands/light` alors que le C ne s'abonne à rien — grep vérifié, zéro
consommateur dans tout le monorepo. (2) L'app envoyait `Authorization: Bearer` alors que l'API
valide `X-API-Key`. (3) L'app appelait `/api/lampadaires`, `/api/incidents`, `/api/devices/*`,
routes inexistantes — l'API n'expose que `/health`, `/status`, `/events`, `/events/latest`.

Décision :
- Le C reste autonome : il pilote sa LED en local, ne s'abonne à aucun canal de commande. La
  publication `commands/light` est retirée côté Python (elle n'avait aucun consommateur).
- Auth : la clé API est saisie à l'écran de connexion et rangée dans `SecureStore`, jamais dans
  la configuration Vite. Artefact ayant motivé ce choix : un build avec `VITE_API_KEY=<sentinelle>`
  produisait `apiKey:"<sentinelle>"` en clair dans `dist/assets/index-*.js` — toute variable
  `VITE_*` est publique par construction.
- Pas de routes d'écriture côté API. `commander()`, `acquitter()` et `listByDevice()` restent
  `not_implemented` côté app, et l'UI affiche l'erreur au lieu de simuler un succès.

Raison : le C autonome rend le pilotage de lampe impossible de bout en bout — ajouter un POST
donnerait un bouton qui ne change rien physiquement. Un vrai flux JWT exigerait comptes, hachage,
émission et refresh dans le repo Python pour un unique consommateur, sans modèle utilisateur au
CDC : disproportionné.

Alternatives rejetées :
- Faire souscrire le C à `commands/light` — rejetée : contredit la décision 2026-07-30 (« le C ne
  bouge pas ») et rouvrirait un composant livré qui fonctionne.
- Flux JWT complet — rejetée : disproportionné, voir ci-dessus.
- Routes POST de pilotage — rejetée : incohérent avec un C autonome.

Réserve assumée : `SecureStore` s'appuie sur `@capacitor/preferences`, non chiffré. Sortir la clé
du bundle est une amélioration, pas une résolution complète du stockage de secret. Tension à noter
avec la décision 2026-07-08 qui rejetait la clé API partagée : celle-ci ne visait que la liaison
cloud (mTLS) — la clé API reste une mesure de transition sur la liaison LAN.

Impact : `HttpAuthRepository` supprimé, remplacé par `ApiKeyAuthRepository` ; `NullRealtimeGateway`
introduit (l'API n'a aucun canal temps réel) ; côté Python, filtre de transition sur les décisions
de vandalisme. Reste à relayer à Cédric : reconnexion MQTT absente (`mqtt_client.c:67`) et mot de
passe en dur (`config.h:19`).

---

## 2026-07-30 — Le firmware C livré fait foi, la doc/le plan s'adaptent

Contexte : le CDC et le plan d'archi décrivaient un capteur ultrason avec délai d'extinction,
module relais, et une convention MQTT JSON multi-topics + canal de commande à distance. Le
firmware C livré (`Lumisafe_pir`) implémente un PIR tout-ou-rien, extinction immédiate, LED
directe sans relais, un unique topic texte brut, aucun canal de commande entrant.

Décision : le C ne bouge pas pour l'instant. Le CDC et le plan d'archi sont corrigés pour décrire
la réalité livrée ; le schéma visé (ultrason, JSON multi-topics, commande à distance) est conservé
comme cible future explicitement non engagée, jamais présenté comme déjà implémenté.

Raison : le firmware fonctionne et n'a pas de raison de changer pour un cadrage documentaire ;
figer le C évite de rouvrir un composant livré sans besoin fonctionnel identifié.

Alternatives rejetées :
- Faire évoluer le C pour matcher le CDC — rejetée : hors périmètre demandé, aucun besoin
  fonctionnel actuel ne le justifie.

Impact : CDC passé en v1.1 ; plan d'archi (`crispy-floating-neumann.md`) corrigé sur 8 sections ;
endpoint `POST /api/lampadaires/{id}/commande` documenté lecture seule tant que le C n'écoute pas
de canal de commande.

---

## 2026-07-08 — Communication externe HYBRIDE

Contexte : le Pi doit alerter les autorités/agent de sécurité et émettre de la télémétrie dev, tout en restant local-first (opérationnel sans internet — slide 12).

Décision : modèle hybride — fonctionnement autonome local, sync opportuniste vers un backend cloud quand une connexion est dispo, fallback direct API SMS pour les alertes critiques. Store-and-forward en file locale (outbox SQLite) avec retry backoff.

Raison : concilie l'exigence local-first avec la remontée d'alertes fiable ; le device n'est jamais bloqué par l'absence de réseau.

Alternatives rejetées :
- Relais cloud pur — rejeté : dépendance réseau permanente, contraire au local-first.
- Local-only + API providers directes — rejeté : app hors-LAN impossible, secrets providers sur le device.

Impact : ajoute un service gateway Python + un backend cloud (long terme) ; définit la stratégie de connectivité miroir côté app.

---

## 2026-07-08 — App mobile : Vue 3 + Ionic + Capacitor, clean architecture

Contexte : app de supervision cliente de l'API locale (et du backend hors-LAN).

Décision : Vue 3 (script setup, TS) + Ionic + Capacitor + Pinia, en clean architecture (domain/ports découplés de l'infra via DI).

Raison : correspond à l'outillage/skill existant (vue3ionic) ; clean archi permet de tester le domaine en isolation et de router LAN/cloud sans toucher au métier.

Alternatives rejetées :
- Angular/React + Ionic — rejeté : pas l'outillage de l'équipe.

Impact : structure `domain/application/infrastructure/presentation` ; Capacitor pour push + secure storage + network.

---

## 2026-07-08 — Sécurité : mTLS device (cloud), TLS partout, RGPD SQLCipher

Contexte : alertes = preuves potentielles (vandalisme), données sensibles (visages, facturation — slides 8, 17).

Décision : identité device par cert X.509 pour la liaison Gateway -> backend cloud (mTLS), TLS sur tout le trafic sortant, aucun port WAN entrant exposé, chiffrement au repos SQLCipher, payloads d'alerte signés (séquence + hash média).

Raison : chaîne de preuve inviolable pour les autorités + conformité RGPD + surface d'attaque minimale.

Alternatives rejetées :
- Auth par clé API partagée — rejeté : pas d'identité device forte ni de révocation propre.

Impact : module `gateway/security/`, provisioning de certs, gestion des secrets hors git. Précision
2026-07-30 : le mTLS ne concerne QUE la liaison cloud ; le broker Mosquitto LOCAL (C <-> Python)
reste en TLS serveur + identifiants, sans certificat client (c'est ce que le firmware implémente).
