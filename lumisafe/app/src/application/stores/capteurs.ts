import { defineStore } from 'pinia'
import { ref } from 'vue'
import { container } from '@/shared/di'
import type { MesureCapteur } from '@/domain/entities/Capteur'
import type { AppError } from '@/shared/errors'

export const useCapteursStore = defineStore('capteurs', () => {
  const parDevice = ref<Record<string, MesureCapteur[]>>({})
  const chargement = ref(false)
  const erreur = ref<AppError | null>(null)

  async function charger(deviceId: string): Promise<void> {
    chargement.value = true
    erreur.value = null
    const res = await container.usecases.consulterCapteurs.execute(deviceId)
    if (res.ok) parDevice.value[deviceId] = res.value
    else erreur.value = res.error
    chargement.value = false
  }

  return { parDevice, chargement, erreur, charger }
})
