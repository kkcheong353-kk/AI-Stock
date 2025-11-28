import { createRouter, createWebHistory } from 'vue-router'
import AnalysisPage from '@/views/AnalysisPage.vue'
import AnalysisDetailPage from '@/views/AnalysisDetailPage.vue'
import HistoryPage from '@/views/HistoryPage.vue'
import SettingsPage from '@/views/SettingsPage.vue'
import LoginPage from '@/views/LoginPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/analysis'
    },
    {
      path: '/analysis',
      name: 'analysis',
      component: AnalysisPage
    },
    {
      path: '/analysis/:requestId',
      name: 'analysis-detail',
      component: AnalysisDetailPage,
      props: true
    },
    {
      path: '/history',
      name: 'history',
      component: HistoryPage
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsPage
    },
    {
      path: '/login',
      name: 'login',
      component: LoginPage
    }
  ],
})

export default router
