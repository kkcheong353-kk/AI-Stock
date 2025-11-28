<template>
    <Dialog v-model:visible="isVisible" :modal="true" :closable="false" :draggable="false" class="confirmation-dialog"
        :style="{ width: '450px' }">
        <template #header>
            <div class="flex items-center gap-3">
                <div class="flex items-center justify-center w-12 h-12 rounded-full" :class="iconBgClass">
                    <i :class="[iconClass, 'text-2xl']"></i>
                </div>
                <h3 class="text-xl font-bold text-gray-800">{{ title }}</h3>
            </div>
        </template>

        <div class="py-4">
            <p class="text-gray-600 text-base leading-relaxed">{{ message }}</p>
            <div v-if="details" class="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p class="text-sm text-gray-700">{{ details }}</p>
            </div>
        </div>

        <template #footer>
            <div class="flex justify-end gap-3">
                <Button :label="cancelLabel" severity="secondary" @click="handleCancel" outlined class="px-6" />
                <Button :label="confirmLabel" :severity="severity" @click="handleConfirm" :loading="isLoading"
                    class="px-6" />
            </div>
        </template>
    </Dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'

export interface ConfirmDialogOptions {
    title: string
    message: string
    details?: string
    confirmLabel?: string
    cancelLabel?: string
    severity?: 'info' | 'warning' | 'danger' | 'success'
    icon?: string
    onConfirm?: () => void | Promise<void>
    onCancel?: () => void
}

const isVisible = ref(false)
const isLoading = ref(false)
const options = ref<ConfirmDialogOptions>({
    title: '確認',
    message: '確定要執行此操作嗎?',
    confirmLabel: '確認',
    cancelLabel: '取消',
    severity: 'info'
})

const iconClass = computed(() => {
    if (options.value.icon) return options.value.icon

    switch (options.value.severity) {
        case 'danger':
            return 'pi pi-exclamation-triangle'
        case 'warning':
            return 'pi pi-exclamation-circle'
        case 'success':
            return 'pi pi-check-circle'
        default:
            return 'pi pi-info-circle'
    }
})

const iconBgClass = computed(() => {
    switch (options.value.severity) {
        case 'danger':
            return 'bg-red-100 text-red-600'
        case 'warning':
            return 'bg-orange-100 text-orange-600'
        case 'success':
            return 'bg-green-100 text-green-600'
        default:
            return 'bg-blue-100 text-blue-600'
    }
})

const title = computed(() => options.value.title)
const message = computed(() => options.value.message)
const details = computed(() => options.value.details)
const confirmLabel = computed(() => options.value.confirmLabel || '確認')
const cancelLabel = computed(() => options.value.cancelLabel || '取消')
const severity = computed(() => options.value.severity || 'info')

async function handleConfirm() {
    if (options.value.onConfirm) {
        isLoading.value = true
        try {
            await options.value.onConfirm()
        } finally {
            isLoading.value = false
        }
    }
    isVisible.value = false
}

function handleCancel() {
    if (options.value.onCancel) {
        options.value.onCancel()
    }
    isVisible.value = false
}

function show(opts: ConfirmDialogOptions) {
    options.value = { ...options.value, ...opts }
    isVisible.value = true
}

defineExpose({ show })
</script>

<style scoped>
.confirmation-dialog :deep(.p-dialog-header) {
    padding: 1.5rem 1.5rem 1rem 1.5rem;
    border-bottom: 1px solid #e5e7eb;
}

.confirmation-dialog :deep(.p-dialog-content) {
    padding: 0 1.5rem;
}

.confirmation-dialog :deep(.p-dialog-footer) {
    padding: 1rem 1.5rem 1.5rem 1.5rem;
    border-top: 1px solid #e5e7eb;
}
</style>
