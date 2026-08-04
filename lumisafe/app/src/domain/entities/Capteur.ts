// Entité Capteur — mesure d'un capteur du lampadaire (CDC 1.5, slides 5, 6).

export type TypeCapteur = 'presence' | 'distance' | 'son' | 'vibration'

export interface MesureCapteur {
  readonly deviceId: string
  readonly type: TypeCapteur
  readonly valeur: number
  readonly unite: string
  /** ISO 8601 */
  readonly horodatage: string
}
