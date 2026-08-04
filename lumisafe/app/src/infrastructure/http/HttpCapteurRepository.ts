import type { CapteurRepository } from '@/domain/ports/CapteurRepository'
import type { MesureCapteur } from '@/domain/entities/Capteur'
import { err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'

// L'API Python (lumisafe_python/api/main.py) n'expose aucune route de mesures
// capteurs (seulement /status et /events) : rien à consommer pour l'instant.
export class HttpCapteurRepository implements CapteurRepository {
  listByDevice(_deviceId: string): Promise<Result<MesureCapteur[]>> {
    return Promise.resolve(
      err(appError('not_implemented', "L'API ne fournit pas encore les mesures capteurs.")),
    )
  }
}
