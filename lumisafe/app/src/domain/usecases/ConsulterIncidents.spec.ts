import { describe, it, expect } from 'vitest'
import { ConsulterIncidents } from './ConsulterIncidents'
import type { IncidentRepository } from '@/domain/ports/IncidentRepository'
import type { Incident } from '@/domain/entities/Incident'
import { ok, type Result } from '@/shared/result'

const inc = (id: string, horodatage: string, acquitte: boolean): Incident => ({
  id, deviceId: 'dev-1', type: 'autre', severite: 'info', message: id, horodatage, acquitte,
})

class FakeRepo implements IncidentRepository {
  constructor(private readonly items: Incident[]) {}
  async list(): Promise<Result<Incident[]>> { return ok(this.items) }
  async acquitter(id: string): Promise<Result<Incident>> { return ok(inc(id, '', true)) }
}

describe('ConsulterIncidents', () => {
  it('place les non-acquittés en premier, puis trie par date décroissante', async () => {
    const repo = new FakeRepo([
      inc('a', '2026-07-01T10:00:00Z', true),
      inc('b', '2026-07-02T10:00:00Z', false),
      inc('c', '2026-07-03T10:00:00Z', false),
    ])
    const res = await new ConsulterIncidents(repo).execute()
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.value.map((i) => i.id)).toEqual(['c', 'b', 'a'])
  })
})
