import type {
  Desabonnement,
  EvenementTempsReel,
  RealtimeGateway,
} from '@/domain/ports/RealtimeGateway'

// L'API Python n'expose aucun canal temps réel (ni WebSocket ni SSE) : rien à
// pousser. Mieux vaut ne rien émettre que d'injecter les faux incidents du mock
// dans une app branchée sur des données réelles.
export class NullRealtimeGateway implements RealtimeGateway {
  subscribe(_handler: (evenement: EvenementTempsReel) => void): Desabonnement {
    return () => {}
  }
}
