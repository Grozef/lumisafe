// Les corps de réponse ci-dessous sont COPIÉS d'appels réels à l'API Python lancée en
// local le 2026-08-06 (uvicorn api.main:app, sans broker ni matériel), pas inventés :
//   curl -i "http://127.0.0.1:8011/events?limit=5"                          -> 422
//   curl -i -H "X-API-Key: mauvaise" "http://127.0.0.1:8011/events?limit=5"  -> 401
//   curl -s -H "X-API-Key: <bonne>" ".../events?event_type=son_anormal&..."  -> 422
import { describe, it, expect, vi, afterEach } from 'vitest'
import { HttpClient } from './HttpClient'
import { ok, type Result } from '@/shared/result'
import type { ConnectivityResolver } from '@/domain/ports/ConnectivityResolver'
import type { SecureStore } from '@/domain/ports/SecureStore'

const CLE_ABSENTE = {
  detail: [{ type: 'missing', loc: ['header', 'x-api-key'], msg: 'Field required', input: null }],
}

const PARAM_INVALIDE = {
  detail: [
    {
      type: 'string_pattern_mismatch',
      loc: ['query', 'event_type'],
      msg: "String should match pattern '^(motion|vandalism)$'",
      input: 'son_anormal',
    },
  ],
}

const CLE_INVALIDE = { detail: 'Clé API invalide.' }

const connectivite: ConnectivityResolver = {
  resolve: async () => ({ cible: 'lan', baseUrl: 'http://lumisafe.local:8000' }),
  onChange: () => {},
}

const storeAvecCle: SecureStore = {
  get: async (): Promise<Result<string | null>> => ok('une-cle'),
  set: async () => ok(undefined),
  remove: async () => ok(undefined),
}

const repondre = (status: number, corps: unknown) => {
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(corps), { status }))
}

const client = () => new HttpClient(connectivite, storeAvecCle)

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HttpClient face aux erreurs réelles de l’API Python', () => {
  it('traduit un 422 « header manquant » en unauthorized, pas en erreur générique', async () => {
    repondre(422, CLE_ABSENTE)
    const res = await client().request('/events?limit=5')
    expect(res.ok).toBe(false)
    if (res.ok) return
    // Le point du correctif : sans ça le 422 tombait dans 'unknown' et l'utilisateur
    // non authentifié restait bloqué sur une erreur sans issue au lieu du login.
    expect(res.error.code).toBe('unauthorized')
  })

  it('traduit un 422 « paramètre hors contrat » en validation, PAS en unauthorized', async () => {
    repondre(422, PARAM_INVALIDE)
    const res = await client().request('/events?event_type=son_anormal')
    expect(res.ok).toBe(false)
    if (res.ok) return
    expect(res.error.code).toBe('validation')
    // Le message doit désigner le paramètre fautif, sinon l'écran n'aide personne.
    expect(res.error.message).toContain('query.event_type')
  })

  it('remonte le message du serveur sur un 401, au lieu de « HTTP 401 »', async () => {
    repondre(401, CLE_INVALIDE)
    const res = await client().request('/events?limit=5')
    expect(res.ok).toBe(false)
    if (res.ok) return
    expect(res.error.code).toBe('unauthorized')
    expect(res.error.message).toBe('Clé API invalide.')
  })

  it('se rabat sur le statut quand le corps n’est pas du JSON exploitable', async () => {
    vi.stubGlobal('fetch', async () => new Response('<html>502</html>', { status: 502 }))
    const res = await client().request('/status')
    expect(res.ok).toBe(false)
    if (res.ok) return
    expect(res.error.code).toBe('unknown')
    expect(res.error.message).toContain('502')
  })
})
