<template>
    <Card v-if="tokenUsage">
        <template #title>分析摘要</template>

        <template #content>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="text-center p-3 bg-blue-50 rounded">
                    <div class="text-2xl font-bold text-blue-600">
                        {{ formatNumber(tokenUsage.inputTokens) }}
                    </div>
                    <div class="text-sm text-gray-600">輸入 Token</div>
                </div>

                <div class="text-center p-3 bg-green-50 rounded">
                    <div class="text-2xl font-bold text-green-600">
                        {{ formatNumber(tokenUsage.outputTokens) }}
                    </div>
                    <div class="text-sm text-gray-600">輸出 Token</div>
                </div>

                <div class="text-center p-3 bg-purple-50 rounded">
                    <div class="text-2xl font-bold text-purple-600">
                        {{ formatNumber(tokenUsage.totalTokens) }}
                    </div>
                    <div class="text-sm text-gray-600">總 Token</div>
                </div>

                <div v-if="duration != null" class="text-center p-3 bg-orange-50 rounded">
                    <div class="text-2xl font-bold text-orange-600">
                        {{ formatDuration(duration) }}
                    </div>
                    <div class="text-sm text-gray-600">總時間</div>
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
