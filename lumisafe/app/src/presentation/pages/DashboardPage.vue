<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonList, IonItem, IonLabel, IonBadge, IonRefresher, IonRefresherContent, IonNote, IonText,
  useIonRouter, onIonViewDidEnter, type RefresherCustomEvent,
} from '@ionic/vue'
import { useLampadairesStore } from '@/application/stores/lampadaires'
import { useIncidentsStore } from '@/application/stores/incidents'
import EtatBadge from '@/presentation/components/EtatBadge.vue'

const lampadaires = useLampadairesStore()
const incidents = useIncidentsStore()
const router = useIonRouter()

async function rafraichir(): Promise<void> {
  await Promise.all([lampadaires.charger(), incidents.charger()])
}

async function onRefresh(ev: RefresherCustomEvent): Promise<void> {
  await rafraichir()
  ev.target.complete()
}

// onIonViewDidEnter couvre aussi la première entrée : ajouter onMounted doublerait le chargement.
onIonViewDidEnter(rafraichir)
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>Supervision</IonTitle>
        <IonButtons slot="end">
          <IonButton @click="router.push('/alertes')">
            Alertes
            <IonBadge
              v-if="incidents.nonAcquittes"
              color="danger"
            >
              {{ incidents.nonAcquittes }}
            </IonBadge>
          </IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <IonRefresher
        slot="fixed"
        @ion-refresh="onRefresh"
      >
        <IonRefresherContent />
      </IonRefresher>

      <IonList>
        <IonItem
          v-for="lamp in lampadaires.items"
          :key="lamp.id"
          button
          :detail="true"
          @click="router.push(`/devices/${lamp.deviceId}/capteurs`)"
        >
          <IonLabel>
            <h2>{{ lamp.nom }}</h2>
            <IonNote>{{ lamp.deviceId }}</IonNote>
          </IonLabel>
          <EtatBadge
            slot="end"
            :etat="lamp.etat"
          />
        </IonItem>
      </IonList>

      <IonText
        v-if="lampadaires.erreur"
        color="danger"
        class="ion-padding"
      >
        <p>{{ lampadaires.erreur.message }}</p>
      </IonText>
    </IonContent>
  </IonPage>
</template>
