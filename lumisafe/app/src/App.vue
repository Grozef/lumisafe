<script setup lang="ts">
import { onMounted } from 'vue'
import { IonApp, IonRouterOutlet } from '@ionic/vue'
import { useIncidentsStore } from '@/application/stores/incidents'
import { container } from '@/shared/di'

const incidents = useIncidentsStore()

// La restauration de session est faite au démarrage (main.ts), avant le routage.
onMounted(() => {
  // Abonnement au flux temps réel : les incidents poussés alimentent le store.
  container.realtime.subscribe((evt) => {
    if (evt.type === 'incident') incidents.ingererTempsReel(evt.payload)
  })
})
</script>

<template>
  <IonApp>
    <IonRouterOutlet />
  </IonApp>
</template>
