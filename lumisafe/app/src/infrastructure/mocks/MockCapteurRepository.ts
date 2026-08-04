import type { CapteurRepository } from '@/domain/ports/CapteurRepository'
import type { MesureCapteur } from '@/domain/entities/Capteur'
import { ok, type Result } from '@/shared/result'
import { capteursFixture } from './fixtures'

export class MockCapteurRepository implements CapteurRepository {
  async listByDevice(deviceId: string): Promise<Result<MesureCapteur[]>> {
    return ok((capteursFixture[deviceId] ?? []).map((m) => ({ ...m })))
  }
}
