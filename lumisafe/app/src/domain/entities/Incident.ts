// Entité Incident — alerte émise par le système (CDC 1.5, slide 7).

export type TypeIncident = 'son_anormal' | 'vibration' | 'intrusion' | 'autre'
export type Severite = 'info' | 'avertissement' | 'critique'

export interface Incident {
  readonly id: string
  readonly deviceId: string
  readonly type: TypeIncident
  readonly severite: Severite
  readonly message: string
  /** ISO 8601 */
  readonly horodatage: string
  readonly acquitte: boolean
  /** empreinte du média-preuve (chaîne de preuve — plan Partie 1) */
  readonly mediaHash?: string
}
