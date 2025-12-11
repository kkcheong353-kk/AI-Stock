<template>
    <div class="fixed z-9999 pointer-events-none sm:mx-0 mx-4" :class="positionClass">
        <TransitionGroup name="toast">
            <div v-for="toast in toasts" :key="toast.id"
                class="pointer-events-auto cursor-pointer mb-3 rounded-lg shadow-md overflow-hidden relative transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lg dark:shadow-md dark:shadow-black/50 dark:hover:shadow-lg dark:hover:shadow-black/60 w-full max-w-sm sm:min-w-[300px]"
                :class="getToastClass(toast.severity)" @click="removeToast(toast.id)">
                <div class="flex items-start p-4 gap-3">
                    <div class="shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-xl">
                        <i :class="getIconClass(toast.severity)"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h4 v-if="toast.summary" class="font-semibold text-sm mb-1 text-inherit leading-tight">{{
                            toast.summary }}</h4>
                        <p v-if="toast.detail" class="text-sm m-0 text-inherit opacity-90 leading-snug">{{ toast.detail
                        }}
                        </p>
                    </div>
                    <button
                        class="shrink-0 bg-transparent border-none cursor-pointer p-1 text-inherit opacity-60 hover:opacity-100 transition-opacity"
                        @click.stop="removeToast(toast.id)">
                        <i class="pi pi-times"></i>
                    </button>
                </div>
                <!-- Progress Bar -->
                <div v-if="toast.life" class="h-[3px] bg-current opacity-50 absolute bottom-0 left-0"
                    :style="getProgressStyle(toast)"></div>
            </div>
        </TransitionGroup>
    </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

export interface ToastMessage {
    id: string
    severity: 'success' | 'error' | 'warning' | 'info'
    summary?: string
    detail?: string
    life?: number
    closable?: boolean
}

export interface ToastOptions {
    position?: 'top-right' | 'top-center' | 'top-left' | 'bottom-right' | 'bottom-center' | 'bottom-left'
}

const props = withDefaults(defineProps<ToastOptions>(), {
    position: 'top-right'
})

const toasts = ref<(ToastMessage & { startTime: number })[]>([])

const positionClass = computed(() => {
    const positions = {
        'top-right': 'top-4 right-4 items-end',
        'top-center': 'top-4 left-1/2 -translate-x-1/2 items-center',
        'top-left': 'top-4 left-4 items-start',
        'bottom-right': 'bottom-4 right-4 items-end',
        'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2 items-center',
        'bottom-left': 'bottom-4 left-4 items-start'
    }
    return positions[props.position] + ' flex flex-col'
})

function getToastClass(severity: ToastMessage['severity']) {
    const classes = {
        success: 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white',
        error: 'bg-gradient-to-br from-red-500 to-red-600 text-white',
        warning: 'bg-gradient-to-br from-amber-500 to-amber-600 text-white',
        info: 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'
    }
    return classes[severity]
}

function getIconClass(severity: ToastMessage['severity']) {
    const icons = {
        success: 'pi pi-check-circle',
        error: 'pi pi-times-circle',
        warning: 'pi pi-exclamation-triangle',
        info: 'pi pi-info-circle'
    }
    return icons[severity]
}

function getProgressStyle(toast: ToastMessage & { startTime: number }) {
    if (!toast.life) return {}
    const elapsed = Date.now() - toast.startTime
    const progress = Math.max(0, 100 - (elapsed / toast.life) * 100)
    return {
        width: `${progress}%`,
        transition: `width ${toast.life}ms linear`
    }
}

function addToast(message: Omit<ToastMessage, 'id'>) {
    const id = `toast-${Date.now()}-${Math.random()}`
    const toast = { ...message, id, startTime: Date.now() }
    toasts.value.push(toast)

    if (message.life) {
        setTimeout(() => {
            removeToast(id)
        }, message.life)
    }
}

function removeToast(id: string) {
    const index = toasts.value.findIndex(t => t.id === id)
    if (index !== -1) {
        toasts.value.splice(index, 1)
    }
}

function clear() {
    toasts.value = []
}

defineExpose({ addToast, removeToast, clear })
</script>

<style scoped>
/* Animations must remain in CSS for Vue TransitionGroup */
.toast-enter-active,
.toast-leave-active {
    transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
    opacity: 0;
    transform: translateX(100%);
}
</style>
