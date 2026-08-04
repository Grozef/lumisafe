import type { Incident } from '@/domain/entities/Incident'
import type { Result } from '@/shared/result'

// Notifications natives (push) — implémenté par un adaptateur Capacitor.
export interface NotificationService {
  requestPermission(): Promise<Result<boolean>>
  /** Notifications d'incident reçues alors que l'app est ouverte. */
  onIncident(handler: (incident: Incident) => void): void
}
