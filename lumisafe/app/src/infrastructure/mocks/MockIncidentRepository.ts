import type { IncidentRepository } from '@/domain/ports/IncidentRepository'
import type { Incident } from '@/domain/entities/Incident'
import { ok, err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'
import { incidentsFixture } from './fixtures'

export class MockIncidentRepository implements IncidentRepository {
  private data: Incident[] = incidentsFixture.map((i) => ({ ...i }))

  async list(): Promise<Result<Incident[]>> {
    return ok(this.data.map((i) => ({ ...i })))
  }

  async acquitter(id: string): Promise<Result<Incident>> {
    const idx = this.data.findIndex((i) => i.id === id)
    if (idx === -1) return err(appError('not_found', `Incident ${id} introuvable`))
    const maj: Incident = { ...this.data[idx]!, acquitte: true }
    this.data[idx] = maj
    return ok({ ...maj })
  }
}
