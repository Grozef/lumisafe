import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { container } from '@/shared/di'
import type { Identifiants, Utilisateur } from '@/domain/entities/Utilisateur'
import type { AppError } from '@/shared/errors'

export const useAuthStore = defineStore('auth', () => {
  const utilisateur = ref<Utilisateur | null>(null)
  const erreur = ref<AppError | null>(null)

  const estConnecte = computed(() => utilisateur.value !== null)
  const role = computed(() => utilisateur.value?.role ?? null)

  async function login(identifiants: Identifiants): Promise<boolean> {
    erreur.value = null
    const res = await container.usecases.authentifier.login(identifiants)
    if (res.ok) {
      utilisateur.value = res.value.utilisateur
      return true
    }
    erreur.value = res.error
    return false
  }

  async function restaurer(): Promise<void> {
    const res = await container.usecases.authentifier.restaurerSession()
    if (res.ok) utilisateur.value = res.value
  }

  async function logout(): Promise<void> {
    await container.usecases.authentifier.logout()
    utilisateur.value = null
  }

  return { utilisateur, erreur, estConnecte, role, login, restaurer, logout }
})
