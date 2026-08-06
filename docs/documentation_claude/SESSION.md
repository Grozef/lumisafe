# SESSION — État de la session en cours
# projet_lumisafe (LumiSafe) — mis à jour le 2026-08-06
# Compteur de réponses : 10

---

## État actuel

Où on en est : les 3 modules sont livrés ET articulés. `lumisafe_python` (livré par Thélia) intégré
au monorepo, ses 3 ruptures d'articulation avec l'app et le C tranchées et corrigées. App rebranchée
sur les 4 routes réelles de l'API. Audit complet passé (74 fichiers, 38 findings). CDC en v1.2.

Dernière action (2026-08-06) : deux défauts corrigés, tous deux invisibles au typecheck.
(1) L'install de Cédric sur le Pi n'affichait que des fixtures : `VITE_USE_MOCKS` retombait sur
`true`, donc tout `npm run build` sans `.env` produisait un bundle de démo (branche HTTP élaguée
par rollup). Mocks passés en opt-in, défaut `lanApiUrl` aligné sur uvicorn (http, 8000).
(2) `HttpClient` ne lisait que le code HTTP et jetait le corps : tout 422 devenait `'unknown'`.
Il lit désormais le corps et distingue clé absente (`loc[0]='header'` -> `unauthorized`, renvoi
au login) et paramètre hors contrat (`'query'` -> `validation`). 4 tests sur charges réelles.

Prochaine étape : faire tourner le runbook sur le Pi avec Cédric (le curl `/events` tranche entre
panne chaîne C->MQTT->SQLite et problème applicatif). Toujours en attente : contrat capteurs et
reconnexion MQTT côté Cédric, arbitrage acquittement + origine CORS côté Thélia.

État git : UN SEUL repo (vérifié 2026-08-06 : aucun `.git` dans `Lumisafe_pir/`,
`lumisafe_python/` ni `lumisafe/`, les 3 sont dans le monorepo — les anciens SHA `0f855c3` /
`e818886` ne désignent plus rien d'accessible ici). Commits du jour : `edeeb54` (build prod),
`57dfb5c` (422 + runbook), `8590025` (gestion des erreurs). Relire `git log` plutôt que cette
ligne, qui vieillit à chaque commit.

---

## Contexte actif

Fichiers modifiés (2026-08-06) : `app/src/shared/config.ts`, `app/.env.example`, `app/README.md`,
`docs/documentation_claude/CONTEXT.md` + ce fichier ; nouveau `docs/RUNBOOK-PI-2026-08-06.md`.

Décisions prises (détail dans DECISIONS.md) :
- Le C reste autonome : commande `commands/light` retirée côté Python, aucun consommateur
- Auth : clé API saisie au login, rangée dans SecureStore — jamais en variable `VITE_*`
- Pas de routes d'écriture côté API : commander / acquitter / capteurs restent indisponibles

Problèmes en suspens :
- 2 CRITIQUE côté C chez Cédric : reconnexion MQTT (`mqtt_client.c:67`), secret (`config.h:19`)
- RIEN testé en conditions réelles : ni broker, ni Pi, ni app sur appareil
- Le C ne publie QUE `motion` (seul `mosquitto_publish`, `src/mqtt_client.c:57` ; `config.h:24` ne
  définit que ce topic). Aucun événement de vandalisme n'est possible : l'écran Alertes, qui filtre
  sur `event_type=vandalism`, restera vide même chaîne complète debout. Bloqué sur CONTRACT_CAPTEURS.

---
## Historique des checkpoints

### 2026-08-06 — le Pi de Cédric n'affichait que des fixtures : cause trouvée et corrigée
Défaut déjà signalé par l'audit du 08-04 (`revue/audit-20260804-1030.txt:36-37`) et non traité :
`VITE_USE_MOCKS` non défini retombait sur `true`, `dist/` étant gitignoré, tout `npm run build`
sans `.env` livrait un bundle de démo sans aucun code HTTP. Mocks passés en opt-in
(`config.ts`), défaut `lanApiUrl` corrigé en `http://lumisafe.local:8000` (l'ancien
`https://...:8443` ne correspondait à rien de servi). Vérifié dans le BUNDLE, pas le source :
`X-API-Key` présent, fixtures absentes, vue-tsc 0 erreur, Vitest 3/3.
Runbook Pi écrit (`docs/RUNBOOK-PI-2026-08-06.md`) : ordre des services, variables requises,
4 curl de contrôle, piège `LUMISAFE_DB_PATH` divergent entre le service MQTT et l'API, section
422 et procédure de reproduction SANS le Pi (l'API démarre sans broker ni matériel).
Gestion des erreurs HTTP refaite : lecture du corps de la réponse au lieu du seul statut,
code `validation` ajouté au domaine, 4 tests sur charges réelles, harnais validé par témoin
planté. Vitest était vert alors que vue-tsc échouait (2 erreurs) : les tests seuls ne suffisent
pas, le typecheck fait partie de la vérification.
→ Prochain : dérouler le runbook sur le Pi avec Cédric.

### 2026-08-04 — articulation des 3 modules + audit + doc
Python intégré, 3 ruptures tranchées, app rebranchée sur `/status` et `/events`, 5 correctifs Python
(dont flood 2-5 Hz), audit 74 fichiers / 38 findings, CDC v1.2, passation. 3 défauts trouvés par
revérification, invisibles au typecheck : bundle élagué, validation perdue en remplaçant un
adaptateur, clé dupliquée. → Prochain : retours de Cédric et Thélia.

### 2026-07-30 — consolidation du trio + plan adapté à l'existant
Plan corrigé (8 sections). Trio dupliqué fusionné dans `docs/documentation_claude/`.

### 2026-07-29 — init + CDC v1.1
Exploration du monorepo, module C intégré au CDC (+42 / -15 lignes).
