import type { MesureCapteur } from '@/domain/entities/Capteur'
import type { Result } from '@/shared/result'

export interface CapteurRepository {
  listByDevice(deviceId: string): Promise<Result<MesureCapteur[]>>
}
