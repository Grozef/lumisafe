import type { Result } from '@/shared/result'

// Stockage sécurisé des jetons (plan : Capacitor Secure Storage, jamais localStorage).
export interface SecureStore {
  get(cle: string): Promise<Result<string | null>>
  set(cle: string, valeur: string): Promise<Result<void>>
  remove(cle: string): Promise<Result<void>>
}
