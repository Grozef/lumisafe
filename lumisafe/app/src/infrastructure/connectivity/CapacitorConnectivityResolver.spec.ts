// Le repli réseau décidait de l'adresse de TOUS les appels suivants sans jamais être
// testé. Quand le Pi ne répondait pas, l'app basculait sur le domaine placeholder
// `api.lumisafe.example` et chaque écran affichait « Échec réseau sur /status » —
// un message qui accuse la route au lieu de dire que le Pi est injoignable.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const getStatus = vi.fn()
vi.mock('@capacitor/network', () => ({
  Network: { getStatus: () => getStatus(), addListener: vi.fn() },
}))

const { CapacitorConnectivityResolver } = await import('./CapacitorConnectivityResolver')
const { appConfig } = await import('@/shared/config')

const cloudInitial = appConfig.cloudConfigure

beforeEach(() => {
  getStatus.mockResolvedValue({ connected: true })
})

afterEach(() => {
  appConfig.cloudConfigure = cloudInitial
  vi.unstubAllGlobals()
})

describe('CapacitorConnectivityResolver', () => {
  it('vise le LAN quand le Pi répond au ping /health', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"status":"ok"}', { status: 200 }))
    const conn = await new CapacitorConnectivityResolver().resolve()
    expect(conn.cible).toBe('lan')
    expect(conn.baseUrl).toBe(appConfig.lanApiUrl)
  })

  it('rend offline — et NON le cloud placeholder — quand le Pi ne répond pas', async () => {
    appConfig.cloudConfigure = false
    vi.stubGlobal('fetch', async () => {
      throw new Error('ECONNREFUSED')
    })
    const conn = await new CapacitorConnectivityResolver().resolve()
    expect(conn.cible).toBe('offline')
    expect(conn.baseUrl).toBeNull()
  })

  it('bascule sur le cloud seulement si une URL cloud a été fournie au build', async () => {
    appConfig.cloudConfigure = true
    vi.stubGlobal('fetch', async () => {
      throw new Error('ECONNREFUSED')
    })
    const conn = await new CapacitorConnectivityResolver().resolve()
    expect(conn.cible).toBe('cloud')
    expect(conn.baseUrl).toBe(appConfig.cloudApiUrl)
  })

  it('rend offline sans même pinger quand l’appareil est hors réseau', async () => {
    getStatus.mockResolvedValue({ connected: false })
    const fetchEspion = vi.fn()
    vi.stubGlobal('fetch', fetchEspion)
    const conn = await new CapacitorConnectivityResolver().resolve()
    expect(conn.cible).toBe('offline')
    expect(fetchEspion).not.toHaveBeenCalled()
  })
})
