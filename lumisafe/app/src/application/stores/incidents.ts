import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { container } from '@/shared/di'
import type { Incident } from '@/domain/entities/Incident'
import type { AppError } from '@/shared/errors'

export const useIncidentsStore = defineStore('incidents', () => {
  const items = ref<Incident[]>([])
  const chargement = ref(false)
  const erreur = ref<AppError | null>(null)

  const nonAcquittes = computed(() => items.value.filter((i) => !i.acquitte).length)

  async function charger(): Promise<void> {
    chargement.value = true
    erreur.value = null
    const res = await container.usecases.consulterIncidents.execute()
    if (res.ok) items.value = res.value
    else erreur.value = res.error
    chargement.value = false
  }

  async function acquitter(id: string): Promise<void> {
    const res = await container.usecases.acquitterIncident.execute(id)
    if (res.ok) {
      const idx = items.value.findIndex((i) => i.id === id)
      if (idx !== -1) items.value[idx] = res.value
    } else {
      erreur.value = res.error
    }
  }

  // Ingestion temps réel (push / WebSocket) : préfixe la liste avec le nouvel incident.
  function ingererTempsReel(incident: Incident): void {
    if (!items.value.some((i) => i.id === incident.id)) items.value.unshift(incident)
  }

  return { items, chargement, erreur, nonAcquittes, charger, acquitter, ingererTempsReel }
})
