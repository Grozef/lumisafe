import type { AuthRepository } from '@/domain/ports/AuthRepository'
import type { Identifiants, Session, Utilisateur } from '@/domain/entities/Utilisateur'
import type { Result } from '@/shared/result'

// Authentification utilisateur et restauration de session (rôles — CDC 1.4).
export class Authentifier {
  constructor(private readonly repo: AuthRepository) {}

  login(identifiants: Identifiants): Promise<Result<Session>> {
    return this.repo.login(identifiants)
  }

  logout(): Promise<Result<void>> {
    return this.repo.logout()
  }

  restaurerSession(): Promise<Result<Utilisateur | null>> {
    return this.repo.currentUser()
  }
}
