import type { ConnectivityResolver } from '@/domain/ports/ConnectivityResolver'
import type { SecureStore } from '@/domain/ports/SecureStore'
import { ok, err, type Result } from '@/shared/result'
import { appError, type AppErrorCode } from '@/shared/errors'

// Clé de stockage de la clé API : déclarée ici, l'écrivain (ApiKeyAuthRepository)
// l'importe — deux littéraux séparés se désynchroniseraient en silence.
export const CLE_API = 'lumisafe.apiKey'

// Client HTTP : résout la base (LAN/cloud) via ConnectivityResolver et authentifie
// via la clé API statique attendue par l'API Python (header X-API-Key, voir
// lumisafe_python/api/auth.py — pas de login/JWT côté backend actuel).
// La clé est lue depuis le stockage sécurisé, où l'écran de connexion l'a rangée :
// la mettre dans la config Vite l'embarquerait en clair dans le bundle.
// Traduit les erreurs techniques en AppError de domaine.
export class HttpClient {
  constructor(
    private readonly connectivity: ConnectivityResolver,
    private readonly store: SecureStore,
  ) {}

  async request<T>(path: string, init: RequestInit = {}): Promise<Result<T>> {
    const conn = await this.connectivity.resolve()
    if (!conn.baseUrl) return err(appError('offline', 'Aucune connexion disponible'))

    const cleRes = await this.store.get(CLE_API)
    const cle = cleRes.ok ? cleRes.value : null

    try {
      const res = await fetch(`${conn.baseUrl}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(cle ? { 'X-API-Key': cle } : {}),
          ...(init.headers ?? {}),
        },
      })
      if (!res.ok) return err(appError(mapStatus(res.status), `HTTP ${res.status} sur ${path}`))
      const value = (res.status === 204 ? undefined : await res.json()) as T
      return ok(value)
    } catch (e) {
      return err(appError('network', `Échec réseau sur ${path}`, e))
    }
  }
}

function mapStatus(status: number): AppErrorCode {
  // 422 : le header X-API-Key est déclaré obligatoire côté API (api/auth.py:23), donc une
  // requête partie sans clé échoue à la validation FastAPI AVANT l'auth — 422, jamais 401.
  // Les paramètres envoyés par l'app sont statiques et vérifiés valides (200 constaté sur
  // /events?event_type=vandalism&limit=50), donc le seul 422 possible ici est l'absence de
  // clé : le traiter comme 'unauthorized' renvoie l'utilisateur au login au lieu d'afficher
  // une erreur générique.
  if (status === 401 || status === 422) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  return 'unknown'
}
