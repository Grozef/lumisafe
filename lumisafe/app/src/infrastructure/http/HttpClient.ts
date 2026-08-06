import type { ConnectivityResolver } from '@/domain/ports/ConnectivityResolver'
import type { SecureStore } from '@/domain/ports/SecureStore'
import { ok, err, type Result } from '@/shared/result'
import { appError, type AppError, type AppErrorCode } from '@/shared/errors'
import { appConfig } from '@/shared/config'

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
    if (!conn.baseUrl) {
      // Nommer l'adresse essayée : sans elle, impossible de distinguer « pas de réseau »
      // de « mauvaise adresse de Pi figée dans le build ».
      return err(appError('offline', `Aucune API joignable (essayé ${appConfig.lanApiUrl}).`))
    }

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
      if (!res.ok) return err(await erreurDepuisReponse(res, path))
      const value = (res.status === 204 ? undefined : await res.json()) as T
      return ok(value)
    } catch (e) {
      return err(appError('network', `Échec réseau sur ${path}`, e))
    }
  }
}

// Formes RÉELLES renvoyées par l'API Python, reproduites en local le 2026-08-06
// (uvicorn api.main:app, sans broker ni matériel) :
//   401/500 -> { "detail": "Clé API invalide." }                        (detail = chaîne)
//   422     -> { "detail": [{ type, loc, msg, input }] }                (detail = liste)
// Le 422 vient de la validation FastAPI, qui s'exécute AVANT la dépendance d'auth : un
// header `X-API-Key` manquant (déclaré obligatoire, api/auth.py:25) ne peut donc PAS
// produire un 401. On distingue les deux causes par `loc[0]` : 'header' = pas de clé
// utilisable -> l'utilisateur doit se reconnecter ; 'query' = requête hors contrat, qui
// est un défaut de l'app et non un problème d'authentification.
interface DetailValidation {
  readonly type: string
  readonly loc: readonly string[]
  readonly msg: string
}

async function erreurDepuisReponse(res: Response, path: string): Promise<AppError> {
  const detail = await lireDetail(res)

  if (Array.isArray(detail)) {
    if (detail.some((d) => d.loc?.[0] === 'header')) {
      return appError('unauthorized', 'Clé API absente : reconnecte-toi pour la saisir.')
    }
    const causes = detail.map((d) => `${d.loc?.join('.') ?? '?'} (${d.msg})`).join(' ; ')
    return appError('validation', `Requête refusée par l'API : ${causes}`)
  }

  // Message du serveur s'il en donne un, sinon on retombe sur le code HTTP seul.
  return appError(mapStatus(res.status), detail ?? `HTTP ${res.status} sur ${path}`)
}

async function lireDetail(res: Response): Promise<string | DetailValidation[] | null> {
  try {
    const corps = (await res.json()) as { detail?: string | DetailValidation[] }
    return corps?.detail ?? null
  } catch {
    // Corps vide ou non JSON : ce n'est pas une erreur en soi, on se rabat sur le statut.
    return null
  }
}

function mapStatus(status: number): AppErrorCode {
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 422) return 'validation'
  return 'unknown'
}
