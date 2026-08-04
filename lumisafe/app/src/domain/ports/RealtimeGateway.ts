import type { Lampadaire } from '@/domain/entities/Lampadaire'
import type { Incident } from '@/domain/entities/Incident'
import type { MesureCapteur } from '@/domain/entities/Capteur'

// Événements temps réel poussés par le Pi (LAN) ou le backend (cloud).
export type EvenementTempsReel =
  | { readonly type: 'lampadaire'; readonly payload: Lampadaire }
  | { readonly type: 'capteur'; readonly payload: MesureCapteur }
  | { readonly type: 'incident'; readonly payload: Incident }

export type Desabonnement = () => void

export interface RealtimeGateway {
  /** S'abonne au flux temps réel ; retourne une fonction de désabonnement. */
  subscribe(handler: (evenement: EvenementTempsReel) => void): Desabonnement
}
