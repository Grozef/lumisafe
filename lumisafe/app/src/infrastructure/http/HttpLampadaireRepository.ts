import type { CommandeLampe, LampadaireRepository } from '@/domain/ports/LampadaireRepository'
import type { EtatLampe, Lampadaire } from '@/domain/entities/Lampadaire'
import { err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'
import type { HttpClient } from './HttpClient'

// Forme réelle de la réponse GET /status de l'API Python (api/schemas.py:
// StatusResponse) — un seul lampadaire supervisé, pas de liste de devices
// distincts côté backend actuel.
interface StatusResponse {
  lamppost_id: string
  light_on: boolean
  alert_active: boolean
  last_motion_at: string | null
  last_vandalism_at: string | null
}

function toLampadaire(status: StatusResponse): Lampadaire {
  const etat: EtatLampe = status.light_on ? 'allume' : 'eteint'
  return {
    id: status.lamppost_id,
    deviceId: status.lamppost_id,
    // L'API ne fournit aucun nom lisible distinct de l'id (voir StatusResponse).
    nom: status.lamppost_id,
    etat,
    // light_on est dérivé du dernier event motion côté API (event_store.get_status) :
    // last_motion_at est donc l'horodatage réel de ce changement d'état. null tant
    // qu'aucune détection n'a été enregistrée — surtout pas '', qui n'est pas une date
    // et se propagerait à l'écran comme un horodatage valide mais vide.
    derniereMaj: status.last_motion_at,
  }
}

// Adaptateur HTTP réel : consomme l'API locale du Pi (ou le backend cloud via HttpClient).
export class HttpLampadaireRepository implements LampadaireRepository {
  constructor(private readonly http: HttpClient) {}

  async list(): Promise<Result<Lampadaire[]>> {
    const res = await this.http.request<StatusResponse>('/status')
    if (!res.ok) return res
    return { ok: true, value: [toLampadaire(res.value)] }
  }

  async getById(id: string): Promise<Result<Lampadaire>> {
    const res = await this.http.request<StatusResponse>('/status')
    if (!res.ok) return res
    if (res.value.lamppost_id !== id) {
      return err(appError('not_found', `Aucun lampadaire avec l'id ${id}`))
    }
    return { ok: true, value: toLampadaire(res.value) }
  }

  // L'API Python n'expose aucune route d'écriture (CORS limité à GET, voir
  // lumisafe_python/api/main.py) : impossible de piloter le lampadaire pour l'instant.
  commander(_id: string, _commande: CommandeLampe): Promise<Result<Lampadaire>> {
    return Promise.resolve(
      err(appError('not_implemented', "L'API ne permet pas encore de piloter le lampadaire.")),
    )
  }
}
