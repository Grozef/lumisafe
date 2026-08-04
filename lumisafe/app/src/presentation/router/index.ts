import { createRouter, createWebHistory } from '@ionic/vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/application/stores/auth'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', name: 'login', component: () => import('@/presentation/pages/LoginPage.vue') },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/presentation/pages/DashboardPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/devices/:deviceId/capteurs',
    name: 'capteurs',
    component: () => import('@/presentation/pages/DetailCapteursPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/alertes',
    name: 'alertes',
    component: () => import('@/presentation/pages/AlertesPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/commandes',
    name: 'commandes',
    component: () => import('@/presentation/pages/CommandesPage.vue'),
    meta: { requiresAuth: true },
  },
]

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.estConnecte) return { name: 'login' }
  return true
})
