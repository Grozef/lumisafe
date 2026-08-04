import type { LampadaireRepository } from '@/domain/ports/LampadaireRepository'
import type { Lampadaire } from '@/domain/entities/Lampadaire'
import type { Result } from '@/shared/result'

// Récupère l'état de tous les lampadaires supervisés (slides 5, 13).
export class SuperviserLampadaires {
  constructor(private readonly repo: LampadaireRepository) {}

  execute(): Promise<Result<Lampadaire[]>> {
    return this.repo.list()
  }
}
