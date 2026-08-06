import { Network } from '@capacitor/network'
import type {
  Connectivite,
  ConnectivityResolver,
} from '@/domain/ports/ConnectivityResolver'
import { appConfig } from '@/shared/config'

// Priorité au LAN (le Pi), repli sur le cloud, sinon offline (plan Partie 1, stratégie app).
export class CapacitorConnectivityResolver implements ConnectivityResolver {
  async resolve(): Promise<Connectivite> {
    const status = await Network.getStatus()
    if (!status.connected) return { cible: 'offline', baseUrl: null }
    if (await this.pingLan()) return { cible: 'lan', baseUrl: appConfig.lanApiUrl }
    // Ne se replier sur le cloud que s'il a VRAIMENT été configuré. Sinon tous les appels
    // partaient vers le domaine placeholder `api.lumisafe.example`, et la seule cause utile
    // — le Pi ne répond pas — était remplacée par « Échec réseau sur /status ».
    if (appConfig.cloudConfigure) return { cible: 'cloud', baseUrl: appConfig.cloudApiUrl }
    return { cible: 'offline', baseUrl: null }
  }

  onChange(handler: (connectivite: Connectivite) => void): void {
    void Network.addListener('networkStatusChange', () => {
      void this.resolve().then(handler)
    })
  }

  private async pingLan(): Promise<boolean> {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 1500)
    try {
      const res = await fetch(`${appConfig.lanApiUrl}/health`, { signal: ctrl.signal })
      return res.ok
    } catch {
      return false
    } finally {
      clearTimeout(timer)
    }
  }
}
