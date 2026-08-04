import type { IncidentRepository } from '@/domain/ports/IncidentRepository'
import type { Incident, Severite, TypeIncident } from '@/domain/entities/Incident'
import { err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'
import type { HttpClient } from './HttpClient'

// Forme réelle d'un événement de l'API Python (api/schemas.py: EventOut).
interface EventOut {
  id: number
  created_at: string
  lamppost_id: string
  event_type: string
  detail: string | null
  light_on: boolean | null
  alert_active: boolean | null
  photo_path: string | null
}

interface EventListResponse {
  count: number
  events: EventOut[]
}

// Formats exacts produits côté Python (lumisafe_python/main.py:
// _apply_vandalism_decision) : "son {db}dB" ou "choc {g}g".
function toTypeIncident(detail: string): TypeIncident {
  if (detail.startsWith('son')) return 'son_anormal'
  if (detail.startsWith('choc')) return 'vibration'
  return 'autre'
}

function toIncident(event: EventOut): Incident {
  const detail = event.detail ?? ''
  const severite: Severite = event.alert_active ? 'critique' : 'info'
  const message = event.alert_active
    ? `Vandalisme suspecté (${detail})`
    : `Fin d'alerte (${detail})`

  return {
    id: String(event.id),
    deviceId: event.lamppost_id,
    type: toTypeIncident(detail),
    severite,
    message,
    horodatage: event.created_at,
    // L'API ne conserve aucun état d'acquittement (pas de champ dédié dans
    // EventOut) : tout incident remonté est donc toujours non acquitté.
    acquitte: false,
  }
}

export class HttpIncidentRepository implements IncidentRepository {
  constructor(private readonly http: HttpClient) {}

  async list(): Promise<Result<Incident[]>> {
    // Seuls les events 'vandalism' sont des incidents/alertes au sens du CDC ;
    // 'motion' est l'activité normale du lampadaire, pas une alerte.
    const res = await this.http.request<EventListResponse>('/events?event_type=vandalism&limit=50')
    if (!res.ok) return res
    return { ok: true, value: res.value.events.map(toIncident) }
  }

  // L'API Python n'expose aucune route d'écriture (CORS limité à GET, voir
  // lumisafe_python/api/main.py) : impossible d'acquitter un incident pour l'instant.
  acquitter(_id: string): Promise<Result<Incident>> {
    return Promise.resolve(
      err(appError('not_implemented', "L'API ne permet pas encore d'acquitter un incident.")),
    )
  }
}
