<template>
    <Card v-if="workflow.length > 0">
        <template #title>分析進度</template>

        <template #content>
            <ProgressBar :value="progress" :style="getProgressStyle(status)" class="mb-4" />

            <div class="space-y-2">
                <div v-for="step in workflow" :key="step.id" class="flex items-center gap-2 p-2 rounded"
                    :class="getStepClass(step.status)">
                    <i :class="getStatusIcon(step.status)" />
                    <span class="flex-1 dark:text-gray-200">{{ step.label }}</span>
                    <span class="text-sm text-gray-500 dark:text-gray-400">{{ getStatusText(step.status) }}</span>
                </div>
            </div>
        </template>
    </Card>
</template>

<script setup lang="ts">
import Card from 'primevue/card'
import ProgressBar from 'primevue/progressbar'
import type { WorkflowStep } from '@/types'

defineProps<{
    workflow: WorkflowStep[]
    progress: number
    status?: string
}>()

function getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
        'idle': 'pi pi-circle text-gray-400',
        'processing': 'pi pi-spin pi-spinner text-blue-500',
        'completed': 'pi pi-check-circle text-green-500',
        'failed': 'pi pi-times-circle text-red-500'
    }
    return icons[status] || 'pi pi-circle'
}

function getStatusText(status: string): string {
    const texts: Record<string, string> = {
        'idle': '等待中',
        'processing': '處理中',
        'completed': '已完成',
        'failed': '失敗'
    }
    return texts[status] || status
}

function getStepClass(status: string): string {
    const classes: Record<string, string> = {
        'processing': 'bg-blue-50 dark:bg-blue-900/20',
        'completed': 'bg-green-50 dark:bg-green-900/20',
        'failed': 'bg-red-50 dark:bg-red-900/20'
    }
    return classes[status] || ''
}

function getProgressColor(status?: string): string {
    if (status === 'failed' || status === 'error') {
        return 'danger'
    }
    return 'primary'
}

function getProgressStyle(status?: string): Record<string, string> {
    if (status === 'failed' || status === 'error') {
        return { '--p-progressbar-value-background': '#ef4444' }
    }
    return {}
}
</script>
