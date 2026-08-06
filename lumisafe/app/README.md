# LumiSafe — App mobile de supervision

Ionic + Vue 3 (script setup, TS) + Pinia + Capacitor, en clean architecture.

## Démarrer

Procédure complète d'installation, de build et de diagnostic : `INSTALLATION.md`.
À lire avant toute mise en service — `.env` et `dist/` n'étant pas versionnés, un
`git pull` ne suffit jamais à réparer une installation qui affiche des maquettes.

```bash
npm ci
cp .env.example .env   # pointer VITE_LAN_API_URL vers l'API Python du Pi
npm run dev            # http://localhost:5173
npm test               # tests unitaires (Vitest)
```

## Architecture (dépendances dirigées vers le domaine)

```
src/
  domain/          entités, use cases, ports (interfaces) — TS pur, zéro dépendance framework
  application/     stores Pinia (orchestrent les use cases via le conteneur DI)
  infrastructure/  adaptateurs : http (LAN+cloud), connectivity, capacitor, mocks
  presentation/    pages Ionic Vue, composants, router
  shared/          config, conteneur DI, Result, erreurs
```

Règle : `domain/` n'importe jamais l'infrastructure. Le wiring ports -> adaptateurs est centralisé
dans `src/shared/di.ts`, qui bascule mock vs HTTP selon `VITE_USE_MOCKS`.

Les mocks sont OPT-IN : un build sans variable d'environnement parle à la vraie API. Un build
mocké ne contient aucun code HTTP — rollup élague la branche morte, et ni le typecheck ni les
tests ne le montrent. Seul contrôle valable avant de déployer un `dist/` :

```bash
grep -l "X-API-Key" dist/assets/*.js      # doit renvoyer un fichier
grep -l "Rue des Lilas" dist/assets/*.js  # ne doit rien renvoyer
```

## Connectivité hybride

`ConnectivityResolver` choisit la cible réseau : le Pi sur le LAN en priorité, repli sur le
backend cloud, sinon hors ligne — miroir applicatif du modèle edge (voir le plan d'archi).

## Sécurité

- Secrets dans un `SecureStore` (adaptateur Capacitor). NOTE : l'implémentation actuelle
  s'appuie sur `@capacitor/preferences` (non chiffré) — à remplacer par un plugin de
  stockage sécurisé en production, en gardant l'interface `SecureStore`.
- Auth par clé API (`ApiKeyAuthRepository`) : l'API Python valide une clé statique dans
  `X-API-Key`, sans comptes ni jetons. La clé est saisie à l'écran de connexion et rangée
  dans le `SecureStore` — jamais dans la config Vite, où toute variable `VITE_*` finirait
  en clair dans le bundle livré. Gating de routes par `requiresAuth`.

## Limites actuelles face à l'API Python

L'API n'expose que `/health`, `/status`, `/events`, `/events/latest`, toutes en lecture. Les
adaptateurs correspondants renvoient donc `not_implemented` plutôt que d'appeler des routes
absentes :

- piloter un lampadaire — le module C est autonome et ne s'abonne à aucun canal de commande
- acquitter un incident — aucune route d'écriture, et l'API ne stocke pas cet état
- consulter les mesures capteurs — aucune route ne les expose

## Reste à faire

- RealtimeGateway WebSocket/SSE réel (aucun canal temps réel côté API : `NullRealtimeGateway`).
- Adaptateur de stockage réellement sécurisé (Keychain/Keystore).
- Gating UI fin par rôle (agent_securite / exploitant / admin).
- Renommer le champ « Mot de passe » de l'écran de connexion en « Clé API ».
