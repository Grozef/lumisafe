import type { IncidentRepository } from '@/domain/ports/IncidentRepository'
import type { Incident } from '@/domain/entities/Incident'
import type { Result } from '@/shared/result'

// Liste les incidents/alertes, les plus récents et non acquittés d'abord (slide 7).
export class ConsulterIncidents {
  constructor(private readonly repo: IncidentRepository) {}

  async execute(): Promise<Result<Incident[]>> {
    const res = await this.repo.list()
    if (!res.ok) return res
    const tries = [...res.value].sort((a, b) => {
      if (a.acquitte !== b.acquitte) return a.acquitte ? 1 : -1
      return b.horodatage.localeCompare(a.horodatage)
    })
    return { ok: true, value: tries }
  }
}
