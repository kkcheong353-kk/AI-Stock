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

const confirmDialogRef = ref()
const toastRef = ref()

const { setDialogRef } = useConfirmDialog()
const { setToastRef } = useToast()
const authStore = useAuthStore()
const { initTheme } = useTheme()

onMounted(async () => {
  setDialogRef(confirmDialogRef.value)
  setToastRef(toastRef.value)

  // 初始化主題
  await initTheme()

  // 如果有 token，獲取當前用戶信息
  if (authStore.isAuthenticated) {
    await authStore.fetchCurrentUser()
  }
})
</script>
