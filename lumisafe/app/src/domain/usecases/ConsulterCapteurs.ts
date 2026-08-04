import type { CapteurRepository } from '@/domain/ports/CapteurRepository'
import type { MesureCapteur } from '@/domain/entities/Capteur'
import type { Result } from '@/shared/result'

// Consulte les mesures des capteurs d'un device (présence, son, vibration — slides 5, 6).
export class ConsulterCapteurs {
  constructor(private readonly repo: CapteurRepository) {}

  execute(deviceId: string): Promise<Result<MesureCapteur[]>> {
    return this.repo.listByDevice(deviceId)
  }
}
