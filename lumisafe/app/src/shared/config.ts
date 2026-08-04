// Configuration applicative — lue depuis les variables d'environnement Vite.
// Aucune logique métier ici : uniquement des valeurs de cadrage.

// La clé API n'est volontairement PAS ici : toute variable VITE_* est inlinée en
// clair dans le bundle livré. Elle est saisie à la connexion et rangée dans le
// stockage sécurisé (voir ApiKeyAuthRepository).
export interface AppConfig {
  lanApiUrl: string
  cloudApiUrl: string
  useMocks: boolean
}

export const appConfig: AppConfig = {
  lanApiUrl: import.meta.env.VITE_LAN_API_URL ?? 'https://lumisafe.local:8443',
  cloudApiUrl: import.meta.env.VITE_CLOUD_API_URL ?? 'https://api.lumisafe.example',
  useMocks: (import.meta.env.VITE_USE_MOCKS ?? 'true') === 'true',
}
