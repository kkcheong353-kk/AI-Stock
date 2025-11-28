<template>
  <div id="app">
    <NavBar />
    <router-view />
    <ConfirmationDialog ref="confirmDialogRef" />
    <ToastNotification ref="toastRef" position="top-right" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import NavBar from '@/components/nav/NavBar.vue'
import { ConfirmationDialog, ToastNotification } from '@/components/ui'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { useToast } from '@/composables/useToast'

const confirmDialogRef = ref()
const toastRef = ref()

const { setDialogRef } = useConfirmDialog()
const { setToastRef } = useToast()

onMounted(() => {
  setDialogRef(confirmDialogRef.value)
  setToastRef(toastRef.value)
})
</script>
