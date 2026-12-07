<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  onIonViewDidEnter,
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonList, IonItem, IonLabel, IonNote, IonText,
} from '@ionic/vue'
import { useCapteursStore } from '@/application/stores/capteurs'
import type { TypeCapteur } from '@/domain/entities/Capteur'

const route = useRoute()
const capteurs = useCapteursStore()

const deviceId = computed(() => String(route.params.deviceId))
const mesures = computed(() => capteurs.parDevice[deviceId.value] ?? [])

const libelles: Record<TypeCapteur, string> = {
  presence: 'Présence',
  distance: 'Distance',
  son: 'Niveau sonore',
  vibration: 'Vibration',
}

// rechargé à chaque retour sur la page (onMounted ne repasse pas : la page reste dans le DOM)
onIonViewDidEnter(() => capteurs.charger(deviceId.value))
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonBackButton default-href="/dashboard" />
        </IonButtons>
        <IonTitle>Capteurs — {{ deviceId }}</IonTitle>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <IonList>
        <IonItem
          v-for="m in mesures"
          :key="m.type"
        >
          <IonLabel>{{ libelles[m.type] }}</IonLabel>
          <IonNote slot="end">
            {{ m.valeur }} {{ m.unite }}
          </IonNote>
        </IonItem>
      </IonList>

      <IonText
        v-if="capteurs.erreur"
        color="danger"
        class="ion-padding"
      >
        <p>{{ capteurs.erreur.message }}</p>
      </IonText>
    </IonContent>
  </IonPage>
</template>
