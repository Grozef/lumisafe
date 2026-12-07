<script setup lang="ts">
import { ref } from 'vue'
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonItem, IonInput, IonButton, IonText, useIonRouter,
} from '@ionic/vue'
import { useAuthStore } from '@/application/stores/auth'

const auth = useAuthStore()
const router = useIonRouter()

const login = ref('')
const motDePasse = ref('')
const enCours = ref(false)

async function soumettre(): Promise<void> {
  enCours.value = true
  const ok = await auth.login({ login: login.value, motDePasse: motDePasse.value })
  enCours.value = false
  if (ok) router.replace('/dashboard')
}
</script>

<template>
  <IonPage>
    <IonHeader>
      <IonToolbar>
        <IonTitle>LumiSafe</IonTitle>
      </IonToolbar>
    </IonHeader>
    <IonContent class="ion-padding">
      <IonItem>
        <IonInput
          v-model="login"
          label="Identifiant"
          label-placement="stacked"
        />
      </IonItem>
      <IonItem>
        <IonInput
          v-model="motDePasse"
          type="password"
          label="Mot de passe"
          label-placement="stacked"
        />
      </IonItem>

      <IonText
        v-if="auth.erreur"
        color="danger"
      >
        <p>{{ auth.erreur.message }}</p>
      </IonText>

      <IonButton
        expand="block"
        class="ion-margin-top"
        :disabled="enCours"
        @click="soumettre"
      >
        Se connecter
      </IonButton>
    </IonContent>
  </IonPage>
</template>
