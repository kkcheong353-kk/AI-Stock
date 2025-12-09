<template>
    <Fieldset :legend="step.label" :toggleable="true" :collapsed="collapsed" class="mb-4 min-w-0"
        :pt="{ content: { class: 'max-w-full overflow-hidden' } }">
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
            <h3 class="text-lg font-semibold mb-2 dark:text-gray-100">原始數據</h3>
            <template v-for="(dataValue, dataKey) in step.report.rawData" :key="dataKey">
                <Fieldset :legend="getDataTitle(String(dataKey))" :toggleable="true" :collapsed="true"
                    class="mb-4 min-w-0">
                    <NewsDataTable
                        v-if="(dataKey === 'companyNews' || dataKey === 'globalNews') && typeof dataValue === 'string'"
                        :newsJson="dataValue" />
                    <DynamicJsonTable v-else-if="shouldUseJsonTable(dataKey, dataValue)"
                        :jsonData="getJsonData(dataValue)" />
                    <DynamicJsonTable v-else-if="typeof dataValue === 'object' && dataValue !== null"
                        :jsonData="dataValue" />
                    <div v-else class="text-sm text-gray-500 dark:text-gray-400">{{ dataValue }}</div>
                </Fieldset>
            </template>
        </div>
    </Fieldset>
</template>

<script setup lang="ts">
import Fieldset from 'primevue/fieldset'
import VueMarkdown from 'vue-markdown-render'
import type { WorkflowStep } from '@/types'
import { formatDuration, formatNumber } from '@/utils/formatters'
import { normalizeMarkdown } from '@/utils/markdown'
import DynamicJsonTable from '@/components/tables/DynamicJsonTable.vue'
import NewsDataTable from '@/components/tables/NewsDataTable.vue'

defineProps<{
    step: WorkflowStep
    collapsed?: boolean
}>()

// 根據分析類型取得顏色樣式
function getStepColorClass(analysisType: string): string {
    const colorMap: Record<string, string> = {
        market: "bg-blue-50 dark:bg-blue-900/20 border-blue-400 dark:border-blue-600",
        news: "bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600",
        fundamentals: "bg-purple-50 dark:bg-purple-900/20 border-purple-400 dark:border-purple-600",
        bull: "bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600",
        bear: "bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600",
        trader: "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-400 dark:border-indigo-600",
        research_manager: "bg-cyan-50 dark:bg-cyan-900/20 border-cyan-400 dark:border-cyan-600",
        risky: "bg-orange-50 dark:bg-orange-900/20 border-orange-400 dark:border-orange-600",
        safe: "bg-teal-50 dark:bg-teal-900/20 border-teal-400 dark:border-teal-600",
        neutral: "bg-gray-50 dark:bg-gray-900/20 border-gray-400 dark:border-gray-600",
        risk_judge: "bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600",
    };
    return colorMap[analysisType] || "bg-gray-50 dark:bg-gray-900/20 border-gray-400 dark:border-gray-600";
}

function getDataTitle(dataKey: string): string {
    const titleMap: Record<string, string> = {
        'companyNews': '公司新聞',
        'globalNews': '全球新聞',
        'stockData': '股票數據',
        'indicators': '技術指標',
        'fundamentals': '基本面數據',
        'balanceSheet': '資產負債表',
        'cashflow': '現金流量表',
        'incomeStatement': '損益表',
        'financialRatios': '財務比率',
        'dividendHistory': '派息紀錄',
        'earningsSummary': '盈利摘要',
        'shareBuyback': '回購紀錄'
    }
    return titleMap[dataKey] || dataKey
}

function shouldUseJsonTable(dataKey: string, dataValue: any): boolean {
    // 只檢查 dataKey 是否為指定的類型
    const jsonDataKeys = [
        'fundamentals',
        'balanceSheet',
        'cashflow',
        'incomeStatement',
        'financialRatios',
        'dividendHistory',
        'earningsSummary',
        'shareBuyback'
    ]
    return jsonDataKeys.includes(dataKey)
}

function getJsonData(dataValue: any): any {
    // 如果已經是物件，直接返回
    if (typeof dataValue === 'object' && dataValue !== null) {
        return dataValue
    }

    // 如果是字串，嘗試解析 JSON（只解析一次）
    if (typeof dataValue === 'string') {
        try {
            const parsed = JSON.parse(dataValue)
            // 確保解析結果不是 null (因為 JSON.parse("null") 會返回 null)
            return parsed !== null ? parsed : {}
        } catch {
            // 如果解析失敗，返回空物件
            return {}
        }
    }

    // 如果是 null, undefined 或其他非物件類型，返回空物件以避免 Prop 錯誤
    return {}
}
</script>
