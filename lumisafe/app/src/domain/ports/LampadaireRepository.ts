import type { Lampadaire } from '@/domain/entities/Lampadaire'
import type { Result } from '@/shared/result'

export type CommandeLampe = 'allumer' | 'eteindre' | 'test'

export interface LampadaireRepository {
  list(): Promise<Result<Lampadaire[]>>
  getById(id: string): Promise<Result<Lampadaire>>
  /** Déclenche une commande de test/pilotage via l'API locale (slide 13). */
  commander(id: string, commande: CommandeLampe): Promise<Result<Lampadaire>>
}
