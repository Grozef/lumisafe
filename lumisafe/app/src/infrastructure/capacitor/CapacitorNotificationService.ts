import { PushNotifications } from '@capacitor/push-notifications'
import type { NotificationService } from '@/domain/ports/NotificationService'
import type { Incident } from '@/domain/entities/Incident'
import { ok, err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'

// Adaptateur push natif (FCM/APNs via Capacitor) pour les alertes d'incident (slide 7).
export class CapacitorNotificationService implements NotificationService {
  async requestPermission(): Promise<Result<boolean>> {
    try {
      const perm = await PushNotifications.requestPermissions()
      if (perm.receive !== 'granted') return ok(false)
      await PushNotifications.register()
      return ok(true)
    } catch (e) {
      return err(appError('unknown', 'Autorisation notifications refusée', e))
    }
  }

  onIncident(handler: (incident: Incident) => void): void {
    void PushNotifications.addListener('pushNotificationReceived', (notif) => {
      const data = notif.data as Partial<Incident> | undefined
      if (data?.id && data.deviceId) handler(data as Incident)
    })
  }
}
