// Vérification d'articulation : les mappers reçoivent-ils correctement la charge utile
// RÉELLE de l'API Python ? Les deux payloads ci-dessous sont copiés tels quels d'un appel
// à un service lancé en local (uvicorn api.main:app), pas inventés.
import { describe, it, expect } from 'vitest'
import { HttpLampadaireRepository } from './HttpLampadaireRepository'
import { HttpIncidentRepository } from './HttpIncidentRepository'
import { ok, type Result } from '@/shared/result'
import type { HttpClient } from './HttpClient'

const STATUS_REEL = {
  lamppost_id: 'lamppost1',
  light_on: true,
  alert_active: false,
  last_motion_at: '2026-08-04T13:07:45.484709+00:00',
  last_vandalism_at: '2026-08-04T13:07:45.498359+00:00',
}

const EVENTS_REEL = {
  count: 2,
  events: [
    {
      id: 3,
      created_at: '2026-08-04T13:07:45.498359+00:00',
      lamppost_id: 'lamppost1',
      event_type: 'vandalism',
      detail: 'son 41.0dB',
      light_on: null,
      alert_active: false,
      photo_path: null,
    },
    {
      id: 2,
      created_at: '2026-08-04T13:07:45.491484+00:00',
      lamppost_id: 'lamppost1',
      event_type: 'vandalism',
      detail: 'son 72.4dB',
      light_on: null,
      alert_active: true,
      photo_path: '/home/pi/lumisafe/captures/demo_vandal.jpg',
    },
  ],
}

const clientRendant = (charge: unknown): HttpClient =>
  ({ request: async <T>(): Promise<Result<T>> => ok(charge as T) }) as unknown as HttpClient

describe('mappers face à la charge utile réelle de l’API Python', () => {
  it('traduit /status en un lampadaire allumé horodaté', async () => {
    const res = await new HttpLampadaireRepository(clientRendant(STATUS_REEL)).list()
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.value).toHaveLength(1)
    expect(res.value[0]).toEqual({
      id: 'lamppost1',
      deviceId: 'lamppost1',
      nom: 'lamppost1',
      etat: 'allume',
      derniereMaj: '2026-08-04T13:07:45.484709+00:00',
    })
  })

  it('rend derniereMaj null sur une base vide, pas une chaîne vide', async () => {
    // Charge utile réelle d'une base fraîche : l'API renvoie null tant qu'aucun
    // event motion n'a été enregistré (vérifié sur uvicorn local, base neuve).
    const statusVierge = { ...STATUS_REEL, light_on: false, last_motion_at: null }
    const res = await new HttpLampadaireRepository(clientRendant(statusVierge)).list()
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.value[0]?.derniereMaj).toBeNull()
  })

  it('déduit le type d’incident du préfixe de detail produit par le Python', async () => {
    const res = await new HttpIncidentRepository(clientRendant(EVENTS_REEL)).list()
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.value.map((i) => i.type)).toEqual(['son_anormal', 'son_anormal'])
    expect(res.value.map((i) => i.severite)).toEqual(['info', 'critique'])
    expect(res.value[0]?.message).toBe("Fin d'alerte (son 41.0dB)")
    expect(res.value[1]?.message).toBe('Vandalisme suspecté (son 72.4dB)')
    // L'API ne stocke aucun acquittement : tout incident remonte non acquitté.
    expect(res.value.every((i) => !i.acquitte)).toBe(true)
  })
})
