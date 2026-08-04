// Entité Device — un Raspberry LumiSafe supervisé (plan, slide 9).

export type StatutDevice = 'en_ligne' | 'hors_ligne'

export interface Device {
  readonly id: string
  readonly nom: string
  readonly statut: StatutDevice
  readonly version: string
  /** ISO 8601 — dernier heartbeat reçu */
  readonly dernierContact: string
}
