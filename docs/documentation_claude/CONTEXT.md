# CONTEXT — projet_lumisafe (MAJ quand l'archi change · LIMITE 40 lignes)

## Vue d'ensemble
Projet IoT sur Raspberry Pi 5 (LumiSafe / Team-Rocket, commanditaire IT-Akademy) : lampadaire qui
s'allume à l'approche, surveille si nécessaire, alerte un agent de sécurité ; local-first, -30 %
d'énergie visé. 3 sous-projets LIVRÉS + un backend cloud non commencé (cf. plan d'archi).
Stack : `lumisafe/app` = Ionic 8 + Vue 3 (TS 5.4) + Pinia + Capacitor 6 + Vite 5 + Vitest ·
`Lumisafe_pir` = C (gcc -Wall -Wextra -O2) + libgpiod + libmosquitto TLS · `lumisafe_python` =
Python 3.9+ + paho-mqtt 1.6.1 + FastAPI + uvicorn + SQLite (+ picamera2 sur Pi).

## Structure
```
lumisafe/app/src/   domain/ · application/ (stores Pinia) · infrastructure/ (http, mocks,
                    capacitor, connectivity, realtime) · presentation/ · shared/
lumisafe/           docs/documentation_contractuelle/ (CDC md+html, pdf) · docs/documentation_technique/
                    brand-lumisafe/ · plans/ (vide) · revue/ (audits de l'APP seule)
docs/               documentation_claude/ (ce trio + plan d'archi) · PASSATION-*.md
revue/              audits du MONOREPO entier (racine) — à ne pas confondre avec lumisafe/revue/
Lumisafe_pir/       include/*.h (interfaces) + src/*.c (impl) + Makefile
lumisafe_python/    main.py (service MQTT) · lumisafe/ (domaine + infra) · api/ (REST FastAPI)
backend/            PAS ENCORE COMMENCÉ (cloud, vision long terme, cf. plan d'archi)
```
Points d'entrée : `app/src/main.ts` + `src/shared/di.ts` (conteneur DI) · `Lumisafe_pir/src/main.c`
(poll PIR 200 ms) + `include/config.h` · `lumisafe_python/main.py` et `api/main.py` (process séparés).

## Conventions
Nommage : domaine en FRANÇAIS (`Lampadaire`, `SuperviserLampadaires`) ; adaptateurs préfixés techno
(`Http*Repository`, `Mock*Repository`, `Capacitor*`) ; ports suffixés `Repository`/`Service`/
`Gateway`/`Resolver`. Côté C : interface `.h`, implémentation `.c`.
Patterns : clean architecture vers `domain/` ; `Result` explicite ; `@` -> `src/` ; mock/HTTP par `VITE_USE_MOCKS`, mocks OPT-IN depuis 2026-08-06 (build sans variable = vraie API ; un build mocké n'embarque AUCUN code HTTP, rollup élague).
Invariants : local-first ; MQTT local TLS 8883 + identifiants + ACL par topic (jamais 1883 anonyme) ;
le module C NE BOUGE PAS (2026-07-30) et est AUTONOME — il pilote sa LED en local, ne s'abonne à
aucune commande, le Python observe et historise (2026-08-04). API locale en LECTURE SEULE
(`/health`, `/status`, `/events`, `/events/latest`), auth `X-API-Key` — jamais de secret dans une
variable `VITE_*`, elles sont inlinées en clair dans le bundle.

## Liens
- `crispy-floating-neumann.md` (même dossier) — plan d'archi ; CDC v1.2 : `lumisafe/docs/documentation_contractuelle/`
- `docs/BLOCAGES-2026-08-06.md` (registre des blocages, par propriétaire) ; `docs/PASSATION-2026-08-04.md` (arbitrages) ; `docs/RUNBOOK-PI-2026-08-06.md` (remise en marche sur le Pi) ; README de chaque module ; `lumisafe_python/CONTRACT_CAPTEURS.md`
- API : `VITE_LAN_API_URL` (LAN, prioritaire, défaut `http://lumisafe.local:8000` = ce que sert uvicorn) puis `VITE_CLOUD_API_URL` (repli cloud)
