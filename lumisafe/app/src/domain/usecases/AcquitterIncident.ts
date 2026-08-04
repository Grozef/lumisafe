import type { IncidentRepository } from '@/domain/ports/IncidentRepository'
import type { Incident } from '@/domain/entities/Incident'
import type { Result } from '@/shared/result'

// Acquitte un incident (l'agent de sécurité a pris en compte l'alerte — slide 7).
export class AcquitterIncident {
  constructor(private readonly repo: IncidentRepository) {}

  execute(id: string): Promise<Result<Incident>> {
    return this.repo.acquitter(id)
  }
}
