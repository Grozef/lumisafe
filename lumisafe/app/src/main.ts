import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { IonicVue } from '@ionic/vue'

import App from './App.vue'
import { router } from './presentation/router'
import { useAuthStore } from './application/stores/auth'

// Styles de base Ionic (obligatoires)
import '@ionic/vue/css/core.css'
import '@ionic/vue/css/normalize.css'
import '@ionic/vue/css/structure.css'
import '@ionic/vue/css/typography.css'

const pinia = createPinia()
const app = createApp(App).use(IonicVue).use(pinia).use(router)

// Restaurer la session AVANT le premier routage : sinon la garde du router
// s'exécute avec estConnecte=false et renvoie systématiquement sur /login.
// Un échec de restauration ne doit jamais bloquer le démarrage (repli sur login).
async function bootstrap(): Promise<void> {
  try {
    await useAuthStore(pinia).restaurer()
  } catch {
    // session illisible/corrompue : on démarre déconnecté
  }
  await router.isReady()
  app.mount('#app')
}

void bootstrap()
