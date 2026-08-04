import { Preferences } from '@capacitor/preferences'
import type { SecureStore } from '@/domain/ports/SecureStore'
import { ok, err, type Result } from '@/shared/result'
import { appError } from '@/shared/errors'

// NOTE sécurité : @capacitor/preferences n'est PAS chiffré. Pour la production, remplacer
// par un plugin de stockage sécurisé (Keychain/Keystore) en gardant cette interface SecureStore.
export class CapacitorSecureStore implements SecureStore {
  async get(cle: string): Promise<Result<string | null>> {
    try {
      const { value } = await Preferences.get({ key: cle })
      return ok(value)
    } catch (e) {
      return err(appError('unknown', 'Lecture du stockage sécurisé échouée', e))
    }
  }

  async set(cle: string, valeur: string): Promise<Result<void>> {
    try {
      await Preferences.set({ key: cle, value: valeur })
      return ok(undefined)
    } catch (e) {
      return err(appError('unknown', 'Écriture du stockage sécurisé échouée', e))
    }
  }

  async remove(cle: string): Promise<Result<void>> {
    try {
      await Preferences.remove({ key: cle })
      return ok(undefined)
    } catch (e) {
      return err(appError('unknown', 'Suppression du stockage sécurisé échouée', e))
    }
  }
}
