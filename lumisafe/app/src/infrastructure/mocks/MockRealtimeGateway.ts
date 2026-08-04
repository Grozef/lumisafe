import type {
  Desabonnement,
  EvenementTempsReel,
  RealtimeGateway,
} from '@/domain/ports/RealtimeGateway'

// Simule un flux temps réel : émet périodiquement un incident/capteur pour la démo.
export class MockRealtimeGateway implements RealtimeGateway {
  subscribe(handler: (evenement: EvenementTempsReel) => void): Desabonnement {
    const timer = setInterval(() => {
      handler({
        type: 'incident',
        payload: {
          id: `inc-${Date.now()}`,
          deviceId: 'dev-2',
          type: 'son_anormal',
          severite: 'critique',
          message: 'Nouveau pic de décibels détecté',
          horodatage: new Date().toISOString(),
          acquitte: false,
        },
      })
    }, 30_000)
    return () => clearInterval(timer)
  }
}
