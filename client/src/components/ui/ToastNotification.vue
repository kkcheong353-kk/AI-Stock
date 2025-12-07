<template>
    <div class="toast-container" :class="positionClass">
        <TransitionGroup name="toast">
            <div v-for="toast in toasts" :key="toast.id" class="toast-item" :class="getToastClass(toast.severity)"
                @click="removeToast(toast.id)">
                <div class="toast-content">
                    <div class="toast-icon">
                        <i :class="getIconClass(toast.severity)"></i>
                    </div>
                    <div class="toast-message">
                        <h4 v-if="toast.summary" class="toast-summary">{{ toast.summary }}</h4>
                        <p v-if="toast.detail" class="toast-detail">{{ toast.detail }}</p>
                    </div>
                    <button class="toast-close" @click.stop="removeToast(toast.id)">
                        <i class="pi pi-times"></i>
                    </button>
                </div>
                <div v-if="toast.life" class="toast-progress" :style="getProgressStyle(toast)"></div>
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
        'top-right': 'toast-top-right',
        'top-center': 'toast-top-center',
        'top-left': 'toast-top-left',
        'bottom-right': 'toast-bottom-right',
        'bottom-center': 'toast-bottom-center',
        'bottom-left': 'toast-bottom-left'
    }
    return positions[props.position]
})

function getToastClass(severity: ToastMessage['severity']) {
    const classes = {
        success: 'toast-success',
        error: 'toast-error',
        warning: 'toast-warning',
        info: 'toast-info'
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
.toast-container {
    position: fixed;
    z-index: 9999;
    pointer-events: none;
}

.toast-top-right {
    top: 1rem;
    right: 1rem;
}

.toast-top-center {
    top: 1rem;
    left: 50%;
    transform: translateX(-50%);
}

.toast-top-left {
    top: 1rem;
    left: 1rem;
}

.toast-bottom-right {
    bottom: 1rem;
    right: 1rem;
}

.toast-bottom-center {
    bottom: 1rem;
    left: 50%;
    transform: translateX(-50%);
}

.toast-bottom-left {
    bottom: 1rem;
    left: 1rem;
}

.toast-item {
    min-width: 300px;
    max-width: 400px;
    margin-bottom: 0.75rem;
    border-radius: 0.5rem;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    overflow: hidden;
    pointer-events: auto;
    cursor: pointer;
    transition: all 0.3s ease;
    @apply dark:shadow-md dark:shadow-black/50;
}

.toast-item:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
    @apply dark:shadow-lg dark:shadow-black/60;
}

.toast-content {
    display: flex;
    align-items: flex-start;
    padding: 1rem;
    gap: 0.75rem;
}

.toast-icon {
    flex-shrink: 0;
    width: 2rem;
    height: 2rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    font-size: 1.25rem;
}

.toast-message {
    flex: 1;
    min-width: 0;
}

.toast-summary {
    font-weight: 600;
    font-size: 0.875rem;
    margin: 0 0 0.25rem 0;
    color: inherit;
}

.toast-detail {
    font-size: 0.875rem;
    margin: 0;
    color: inherit;
    opacity: 0.9;
}

.toast-close {
    flex-shrink: 0;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0.25rem;
    color: inherit;
    opacity: 0.6;
    transition: opacity 0.2s;
}

.toast-close:hover {
    opacity: 1;
}

.toast-progress {
    height: 3px;
    background: currentColor;
    opacity: 0.5;
}

/* Toast types */
.toast-success {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    color: white;
}

.toast-error {
    background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
    color: white;
}

.toast-warning {
    background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
    color: white;
}

.toast-info {
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
    color: white;
}

/* Animations */
.toast-enter-active,
.toast-leave-active {
    transition: all 0.3s ease;
}

.toast-enter-from {
    opacity: 0;
    transform: translateX(100%);
}

.toast-leave-to {
    opacity: 0;
    transform: translateX(100%);
}

/* Mobile responsive */
@media (max-width: 640px) {
    .toast-container {
        left: 1rem !important;
        right: 1rem !important;
        transform: none !important;
    }

    .toast-item {
        min-width: auto;
        max-width: none;
    }
}
</style>
