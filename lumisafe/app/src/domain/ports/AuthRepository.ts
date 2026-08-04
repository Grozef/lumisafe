import type { Identifiants, Session, Utilisateur } from '@/domain/entities/Utilisateur'
import type { Result } from '@/shared/result'

export interface AuthRepository {
  login(identifiants: Identifiants): Promise<Result<Session>>
  logout(): Promise<Result<void>>
  /** Session courante restaurée depuis le stockage sécurisé, ou null. */
  currentUser(): Promise<Result<Utilisateur | null>>
}
