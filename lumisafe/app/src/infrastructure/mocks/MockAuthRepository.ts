import type { AuthRepository } from '@/domain/ports/AuthRepository'
import type { Identifiants, Session, Utilisateur } from '@/domain/entities/Utilisateur'
import { ok, err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'
import type { SecureStore } from '@/domain/ports/SecureStore'

const CLE_SESSION = 'lumisafe.session'

// Auth mockée : accepte n'importe quel login non vide, rôle agent_securite par défaut.
export class MockAuthRepository implements AuthRepository {
  constructor(private readonly store: SecureStore) {}

  async login({ login, motDePasse }: Identifiants): Promise<Result<Session>> {
    if (!login || !motDePasse) return err(appError('unauthorized', 'Identifiants requis'))
    const utilisateur: Utilisateur = { id: 'u-1', nom: login, role: 'agent_securite' }
    const session: Session = { utilisateur, accessToken: 'mock-access', refreshToken: 'mock-refresh' }
    await this.store.set(CLE_SESSION, JSON.stringify(utilisateur))
    return ok(session)
  }

  async logout(): Promise<Result<void>> {
    return this.store.remove(CLE_SESSION)
  }

  async currentUser(): Promise<Result<Utilisateur | null>> {
    const res = await this.store.get(CLE_SESSION)
    if (!res.ok) return res
    return ok(res.value ? (JSON.parse(res.value) as Utilisateur) : null)
  }
}
