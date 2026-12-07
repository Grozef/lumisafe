<script setup lang="ts">
import {
  onIonViewDidEnter,
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonList, IonItem, IonLabel, IonButton, IonText,
} from '@ionic/vue'
import { useLampadairesStore } from '@/application/stores/lampadaires'
import EtatBadge from '@/presentation/components/EtatBadge.vue'

// Commandes de test / pilotage via l'API locale (slide 13).
const lampadaires = useLampadairesStore()

// rechargé à chaque retour sur la page (onMounted ne repasse pas : la page reste dans le DOM)
onIonViewDidEnter(() => lampadaires.charger())
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonBackButton default-href="/dashboard" />
        </IonButtons>
        <IonTitle>Commandes de test</IonTitle>
      </IonToolbar>
    </IonHeader>

    <IonContent>
      <IonList>
        <IonItem
          v-for="lamp in lampadaires.items"
          :key="lamp.id"
        >
          <IonLabel>
            <h2>{{ lamp.nom }}</h2>
          </IonLabel>
          <EtatBadge
            slot="end"
            :etat="lamp.etat"
          />
          <IonButtons slot="end">
            <IonButton
              fill="outline"
              size="small"
              @click="lampadaires.commander(lamp.id, 'allumer')"
            >
              Allumer
            </IonButton>
            <IonButton
              fill="outline"
              size="small"
              @click="lampadaires.commander(lamp.id, 'eteindre')"
            >
              Éteindre
            </IonButton>
            <IonButton
              fill="clear"
              size="small"
              @click="lampadaires.commander(lamp.id, 'test')"
            >
              Test
            </IonButton>
          </IonButtons>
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
