import { defineStore } from 'pinia'
import { ref } from 'vue'
import { container } from '@/shared/di'
import type { Lampadaire } from '@/domain/entities/Lampadaire'
import type { CommandeLampe } from '@/domain/ports/LampadaireRepository'
import type { AppError } from '@/shared/errors'

export const useLampadairesStore = defineStore('lampadaires', () => {
  const items = ref<Lampadaire[]>([])
  const chargement = ref(false)
  const erreur = ref<AppError | null>(null)

  async function charger(): Promise<void> {
    chargement.value = true
    erreur.value = null
    const res = await container.usecases.superviserLampadaires.execute()
    if (res.ok) items.value = res.value
    else erreur.value = res.error
    chargement.value = false
  }

  async function commander(id: string, commande: CommandeLampe): Promise<void> {
    const res = await container.usecases.declencherTest.execute(id, commande)
    if (res.ok) {
      const idx = items.value.findIndex((l) => l.id === id)
      if (idx !== -1) items.value[idx] = res.value
    } else {
      erreur.value = res.error
    }
  }

  return { items, chargement, erreur, charger, commander }
})
