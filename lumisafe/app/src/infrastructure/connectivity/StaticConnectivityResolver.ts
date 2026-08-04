import type {
  Connectivite,
  ConnectivityResolver,
} from '@/domain/ports/ConnectivityResolver'

// Résolveur figé pour le mode mock / le dev navigateur (aucun ping réseau).
export class StaticConnectivityResolver implements ConnectivityResolver {
  constructor(private readonly connectivite: Connectivite = { cible: 'lan', baseUrl: 'mock' }) {}

  async resolve(): Promise<Connectivite> {
    return this.connectivite
  }

  onChange(): void {
    // stable : rien à observer
  }
}
