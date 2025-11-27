<template>
    <Fieldset :legend="step.label" :toggleable="true" class="mb-4">
        <!-- Metadata -->
        <div v-if="step.report" class="mb-3 p-3 rounded-lg border-l-4" :class="getStepColorClass(step.analysisType)">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <div>
                    <strong>處理時間:</strong>
                    {{ formatDuration(step.report.metadata.duration) }}
                </div>
                <div>
                    <strong>輸入 Token:</strong>
                    {{ formatNumber(step.report.metadata.tokenUsage.inputTokens) }}
                </div>
                <div>
                    <strong>輸出 Token:</strong>
                    {{ formatNumber(step.report.metadata.tokenUsage.outputTokens) }}
                </div>
                <div>
                    <strong>總 Token:</strong>
                    {{ formatNumber(step.report.metadata.tokenUsage.totalTokens) }}
                </div>
            </div>
        </div>

        <!-- Report Content -->
        <VueMarkdown v-if="step.report?.content" :source="normalizeMarkdown(step.report.content)"
            class="prose prose-sm max-w-none mb-4" />

        <!-- Raw Data -->
        <div v-if="step.report?.rawData && Object.keys(step.report.rawData).length > 0" class="mt-4">
            <h3 class="text-lg font-semibold mb-2">原始數據</h3>
            <template v-for="(dataValue, dataKey) in step.report.rawData" :key="dataKey">
                <div class="mb-4">
                    <h4 class="font-semibold text-gray-700 mb-2">{{ getDataTitle(String(dataKey)) }}</h4>
                    <NewsDataTable
                        v-if="(dataKey === 'companyNews' || dataKey === 'globalNews') && typeof dataValue === 'string'"
                        :newsJson="dataValue" />
                    <DynamicJsonTable v-else-if="typeof dataValue === 'object'" :jsonData="dataValue" />
                    <div v-else class="text-sm text-gray-500">{{ dataValue }}</div>
                </div>
            </template>
        </div>
    </Fieldset>
</template>

<script setup lang="ts">
import Fieldset from 'primevue/fieldset'
import VueMarkdown from 'vue-markdown-render'
import type { WorkflowStep } from '@/types'
import { getStepColorClass } from '@/constants/stepColors'
import { formatDuration, formatNumber } from '@/utils/formatters'
import { normalizeMarkdown } from '@/utils/markdown'
import DynamicJsonTable from '@/components/tables/DynamicJsonTable.vue'
import NewsDataTable from '@/components/tables/NewsDataTable.vue'

defineProps<{
    step: WorkflowStep
}>()

function getDataTitle(dataKey: string): string {
    const titleMap: Record<string, string> = {
        'companyNews': '公司新聞',
        'globalNews': '全球新聞',
        'stockData': '股票數據',
        'indicators': '技術指標',
        'fundamentals': '基本面數據',
        'balanceSheet': '資產負債表',
        'cashflow': '現金流量表',
        'incomeStatement': '損益表'
    }
    return titleMap[dataKey] || dataKey
}
</script>
