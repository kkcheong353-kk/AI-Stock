<template>
  <div id="app">
    <NavBar />
    <router-view />
    <ConfirmationDialog ref="confirmDialogRef" />
    <ToastNotification ref="toastRef" position="top-right" />
    <!-- PrimeVue Components -->
    <ConfirmDialog />
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import NavBar from '@/components/nav/NavBar.vue'
import { ConfirmationDialog, ToastNotification } from '@/components/ui'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/authStore'
import { useTheme } from '@/composables/useTheme'
import { useLanguage } from '@/composables/useLanguage'
import { useErrorHandler } from '@/composables/useErrorHandler'

const confirmDialogRef = ref()
const toastRef = ref()

const { setDialogRef } = useConfirmDialog()
const { setToastRef } = useToast()
const authStore = useAuthStore()
const { initTheme } = useTheme()
const { initLanguage } = useLanguage()
const { handleError } = useErrorHandler()

onMounted(async () => {
  setDialogRef(confirmDialogRef.value)
  setToastRef(toastRef.value)

  // 初始化主題和語言 (從 localStorage)
  initTheme()
  initLanguage()

  // 如果有 token,獲取當前用戶信息
  if (authStore.isAuthenticated) {
    try {
      await authStore.fetchCurrentUser()
    } catch (err) {
      // 靜默處理:不顯示錯誤通知,因為這是背景初始化
      // 如果 token 過期,axios 攔截器會處理 401 並自動登出
      console.warn('Failed to fetch current user on app mount:', err)
    }
  }
})
</script>
