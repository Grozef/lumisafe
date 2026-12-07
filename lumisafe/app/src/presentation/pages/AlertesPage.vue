<script setup lang="ts">
import {
  onIonViewDidEnter,
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonList, IonItem, IonLabel, IonBadge, IonButton, IonNote, IonText,
} from '@ionic/vue'
import { useIncidentsStore } from '@/application/stores/incidents'
import type { Severite } from '@/domain/entities/Incident'

const incidents = useIncidentsStore()

const couleurSeverite: Record<Severite, string> = {
  info: 'medium',
  avertissement: 'warning',
  critique: 'danger',
}

// rechargé à chaque retour sur la page (onMounted ne repasse pas : la page reste dans le DOM)
onIonViewDidEnter(() => incidents.charger())
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonBackButton default-href="/dashboard" />
        </IonButtons>
        <IonTitle>Alertes</IonTitle>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <IonList>
        <IonItem
          v-for="inc in incidents.items"
          :key="inc.id"
        >
          <IonLabel>
            <h2>{{ inc.message }}</h2>
            <IonNote>{{ inc.deviceId }} — {{ new Date(inc.horodatage).toLocaleString('fr-FR') }}</IonNote>
          </IonLabel>
          <IonBadge
            slot="end"
            :color="couleurSeverite[inc.severite]"
          >
            {{ inc.severite }}
          </IonBadge>
          <IonButton
            v-if="!inc.acquitte"
            slot="end"
            fill="outline"
            size="small"
            @click="incidents.acquitter(inc.id)"
          >
            Acquitter
          </IonButton>
          <IonBadge
            v-else
            slot="end"
            color="success"
          >
            Acquitté
          </IonBadge>
        </IonItem>
      </IonList>

      <IonText
        v-if="incidents.erreur"
        color="danger"
        class="ion-padding"
      >
        <p>{{ incidents.erreur.message }}</p>
      </IonText>
    </IonContent>
  </IonPage>
</template>
