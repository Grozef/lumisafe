import type { CommandeLampe, LampadaireRepository } from '@/domain/ports/LampadaireRepository'
import type { Lampadaire } from '@/domain/entities/Lampadaire'
import type { Result } from '@/shared/result'

// Déclenche une commande de test/pilotage sur un lampadaire via l'API locale (slide 13).
export class DeclencherTest {
  constructor(private readonly repo: LampadaireRepository) {}

  execute(id: string, commande: CommandeLampe): Promise<Result<Lampadaire>> {
    return this.repo.commander(id, commande)
  }
}
