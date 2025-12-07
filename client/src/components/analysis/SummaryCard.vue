<template>
    <Card v-if="tokenUsage">
        <template #title>分析摘要</template>

        <template #content>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                    <div class="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {{ formatNumber(tokenUsage.inputTokens) }}
                    </div>
                    <div class="text-sm text-gray-600 dark:text-gray-400">輸入 Token</div>
                </div>

                <div class="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded">
                    <div class="text-2xl font-bold text-green-600 dark:text-green-400">
                        {{ formatNumber(tokenUsage.outputTokens) }}
                    </div>
                    <div class="text-sm text-gray-600 dark:text-gray-400">輸出 Token</div>
                </div>

                <div class="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded">
                    <div class="text-2xl font-bold text-purple-600 dark:text-purple-400">
                        {{ formatNumber(tokenUsage.totalTokens) }}
                    </div>
                    <div class="text-sm text-gray-600 dark:text-gray-400">總 Token</div>
                </div>

                <div v-if="duration != null" class="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded">
                    <div class="text-2xl font-bold text-orange-600 dark:text-orange-400">
                        {{ formatDuration(duration) }}
                    </div>
                    <div class="text-sm text-gray-600 dark:text-gray-400">總時間</div>
                </div>
            </div>
        </template>
    </Card>
</template>

<script setup lang="ts">
import Card from 'primevue/card'
import { formatDuration, formatNumber } from '@/utils/formatters'

defineProps<{
    tokenUsage: {
        inputTokens: number
        outputTokens: number
        totalTokens: number
    } | null
    duration?: number | null
}>()
</script>
