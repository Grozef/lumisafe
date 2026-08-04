import type { CommandeLampe, LampadaireRepository } from '@/domain/ports/LampadaireRepository'
import type { Lampadaire } from '@/domain/entities/Lampadaire'
import { ok, err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'
import { lampadairesFixture } from './fixtures'

export class MockLampadaireRepository implements LampadaireRepository {
  private data: Lampadaire[] = lampadairesFixture.map((l) => ({ ...l }))

  async list(): Promise<Result<Lampadaire[]>> {
    return ok(this.data.map((l) => ({ ...l })))
  }

  async getById(id: string): Promise<Result<Lampadaire>> {
    const found = this.data.find((l) => l.id === id)
    return found ? ok({ ...found }) : err(appError('not_found', `Lampadaire ${id} introuvable`))
  }

  async commander(id: string, commande: CommandeLampe): Promise<Result<Lampadaire>> {
    const idx = this.data.findIndex((l) => l.id === id)
    if (idx === -1) return err(appError('not_found', `Lampadaire ${id} introuvable`))
    const etat = commande === 'allumer' ? 'allume' : commande === 'eteindre' ? 'eteint' : this.data[idx]!.etat
    const maj: Lampadaire = { ...this.data[idx]!, etat, derniereMaj: new Date().toISOString() }
    this.data[idx] = maj
    return ok({ ...maj })
  }
}
