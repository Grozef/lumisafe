// Configuration applicative — lue depuis les variables d'environnement Vite.
// Aucune logique métier ici : uniquement des valeurs de cadrage.

// La clé API n'est volontairement PAS ici : toute variable VITE_* est inlinée en
// clair dans le bundle livré. Elle est saisie à la connexion et rangée dans le
// stockage sécurisé (voir ApiKeyAuthRepository).
export interface AppConfig {
  lanApiUrl: string
  cloudApiUrl: string
  /** Faux tant qu'aucune URL cloud n'a été fournie : le défaut est un placeholder. */
  cloudConfigure: boolean
  useMocks: boolean
}

export const appConfig: AppConfig = {
  // Défaut aligné sur ce que sert réellement l'API Python : uvicorn en HTTP sur
  // le port 8000 (lumisafe_python/lumisafe/config.py, API_PORT).
  lanApiUrl: import.meta.env.VITE_LAN_API_URL ?? 'http://lumisafe.local:8000',
  cloudApiUrl: import.meta.env.VITE_CLOUD_API_URL ?? 'https://api.lumisafe.example',
  cloudConfigure: Boolean(import.meta.env.VITE_CLOUD_API_URL),
  // Les mocks sont OPT-IN : un build sans variable d'environnement parle à la vraie
  // API. Le défaut inverse produisait un bundle de démo dont la branche HTTP était
  // élaguée par rollup (constante `true`), indétectable hors inspection du bundle.
  useMocks: import.meta.env.VITE_USE_MOCKS === 'true',
}
