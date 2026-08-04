// Résout la cible réseau selon la connectivité : le Pi sur le LAN, sinon le backend cloud.
// Miroir applicatif du modèle hybride edge (plan Partie 1).

export type CibleReseau = 'lan' | 'cloud' | 'offline'

export interface Connectivite {
  readonly cible: CibleReseau
  /** URL de base à utiliser, ou null si hors ligne. */
  readonly baseUrl: string | null
}

export interface ConnectivityResolver {
  resolve(): Promise<Connectivite>
  /** Observe les changements de connectivité (LAN <-> cloud <-> offline). */
  onChange(handler: (connectivite: Connectivite) => void): void
}
