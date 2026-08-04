// Entité Lampadaire — état d'un point lumineux supervisé (CDC 1.5, slides 5, 13).

export type EtatLampe = 'allume' | 'eteint'

export interface Lampadaire {
  readonly id: string
  readonly deviceId: string
  readonly nom: string
  readonly etat: EtatLampe
  /** ISO 8601 */
  readonly derniereMaj: string
}
