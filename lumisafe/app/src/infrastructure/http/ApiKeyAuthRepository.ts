import type { AuthRepository } from '@/domain/ports/AuthRepository'
import type { Identifiants, Session, Utilisateur } from '@/domain/entities/Utilisateur'
import { ok, err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'
import type { SecureStore } from '@/domain/ports/SecureStore'
import { CLE_API, type HttpClient } from './HttpClient'

// L'API Python n'a ni comptes ni jetons : elle valide une clé statique dans
// X-API-Key (lumisafe_python/api/auth.py). La clé est donc saisie ici puis
// rangée dans le stockage sécurisé — jamais embarquée dans le bundle, où
// toute variable VITE_* est lisible en clair.
//
// `motDePasse` porte la clé ; `login` n'est pas utilisé (l'API ne distingue
// aucun utilisateur).
export class ApiKeyAuthRepository implements AuthRepository {
  constructor(
    private readonly http: HttpClient,
    private readonly store: SecureStore,
  ) {}

  async login({ motDePasse }: Identifiants): Promise<Result<Session>> {
    if (!motDePasse) return err(appError('unauthorized', 'Clé API requise'))

    const enregistre = await this.store.set(CLE_API, motDePasse)
    if (!enregistre.ok) return enregistre

    // Valide la clé contre l'API : /status est authentifié, donc un 401 la rejette.
    const sonde = await this.http.request<unknown>('/status')
    if (!sonde.ok) {
      await this.store.remove(CLE_API)
      return sonde
    }

    return ok({ utilisateur: utilisateurParDefaut(), accessToken: motDePasse, refreshToken: '' })
  }

  async logout(): Promise<Result<void>> {
    return this.store.remove(CLE_API)
  }

  async currentUser(): Promise<Result<Utilisateur | null>> {
    const res = await this.store.get(CLE_API)
    if (!res.ok) return res
    if (!res.value) return ok(null)

    // Sans cette validation, une clé révoquée côté serveur laisserait l'utilisateur
    // sur un tableau de bord en erreur permanente : aucune vue n'appelle logout().
    const sonde = await this.http.request<unknown>('/status')
    const rejetee =
      !sonde.ok && (sonde.error.code === 'unauthorized' || sonde.error.code === 'forbidden')
    if (rejetee) {
      await this.store.remove(CLE_API)
      return ok(null)
    }

    // API injoignable (hors ligne, Pi éteint) : on garde la session — le service
    // reste utilisable au retour du réseau (principe local-first du plan d'archi).
    return ok(utilisateurParDefaut())
  }
}

// L'API ne renvoie aucune identité : détenir la clé vaut accès unique et complet.
function utilisateurParDefaut(): Utilisateur {
  return { id: 'api-key', nom: 'Exploitant', role: 'exploitant' }
}
