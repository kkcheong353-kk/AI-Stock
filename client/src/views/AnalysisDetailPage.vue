<template>
  <div class="p-4 max-w-7xl mx-auto">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-0">
      <div>
        <h1 class="text-2xl font-bold text-primary dark:text-blue-400">分析詳情</h1>
      </div>
      <div class="flex gap-2">
        <Button label="返回" icon="pi pi-arrow-left" @click="goBack" severity="secondary" />
      </div>
    </div>

    <!-- Request Info Card -->
    <Card v-if="analysisMetaInfo.ticker" class="mb-4">
      <template #title>
        <i class="pi pi-info-circle mr-2"></i>
        基本資訊
      </template>
      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label class="text-sm font-medium text-gray-600 dark:text-gray-400">市場類型</label>
            <p class="text-lg">{{ analysisMetaInfo.marketType || '未指定' }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-600">股票代碼</label>
            <p class="text-lg font-semibold text-primary dark:text-blue-400">{{ analysisMetaInfo.ticker || '未指定' }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-600">交易日期</label>
            <p class="text-lg">{{ analysisMetaInfo.tradingDateStr ? formatDate(analysisMetaInfo.tradingDateStr) : '未指定'
            }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-600">分析提案</label>
            <div class="mt-1">
              <Tag v-if="analysisMetaInfo.proposal" :value="analysisMetaInfo.proposal"
                :severity="getProposalSeverity(analysisMetaInfo.proposal)" />
              <span v-else class="text-gray-400 dark:text-gray-500">無提案內容</span>
            </div>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-600">風險等級</label>
            <div class="mt-1">
              <Tag v-if="analysisMetaInfo.riskLevel !== null && analysisMetaInfo.riskLevel !== undefined"
                :value="formatRiskLevel(analysisMetaInfo.riskLevel)"
                :severity="getRiskLevelSeverity(analysisMetaInfo.riskLevel)" class="text-sm" />
              <span v-else class="text-gray-400 dark:text-gray-500">-</span>
            </div>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-600">建立時間</label>
            <p class="text-lg">{{ formatDateTime(analysisMetaInfo.createdAt) }}</p>
          </div>
        </div>
      </template>
    </Card>

    <!-- Error Display -->
    <Card v-if="analysisMetaInfo.error"
      class="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
      <template #content>
        <div class="flex flex-col items-center justify-between gap-4">
          <div class="text-red-600 dark:text-red-400 flex items-center">
            <i class="pi pi-exclamation-triangle mr-2 text-xl"></i>
            <span class="font-medium">{{ analysisMetaInfo.error }}</span>
          </div>
          <Button label="重新分析" icon="pi pi-refresh" @click="handleRetry" severity="danger" :disabled="loading" />
        </div>
      </template>
    </Card>

    <!-- Export Button -->
    <div v-if="workflow.length > 0" class="flex justify-end mb-4">
      <Button label="匯出 PDF" icon="pi pi-file-pdf" @click="handleExport" :loading="exporting" :disabled="loading"
        severity="secondary" />
    </div>

    <!-- Workflow Progress -->
    <WorkflowProgress v-if="workflow.length > 0" :workflow="workflow" :progress="progress" :status="status"
      class="mb-4" />

    <!-- Summary Card -->
    <SummaryCard v-if="analysisMetaInfo.totalTokenUsage" :tokenUsage="analysisMetaInfo.totalTokenUsage"
      :duration="analysisMetaInfo.totalDuration" class="mb-4" />

    <!-- Charts -->
    <StockChart v-if="chartSeries.length > 0" ref="stockChartRef" :ticker="analysisMetaInfo.ticker || '未知'"
      :chartSeries="chartSeries" :chartOptions="chartOptions" class="mb-4" />
    <RSIChart v-if="rsiSeries.length > 0" ref="rsiChartRef" :rsiSeries="rsiSeries" :rsiOptions="rsiChartOptions"
      class="mb-4" />
    <ATRChart v-if="atrSeries.length > 0" ref="atrChartRef" :atrSeries="atrSeries" :atrOptions="atrChartOptions"
      class="mb-4" />
    <MACDChart v-if="macdSeries.length > 0" ref="macdChartRef" :macdSeries="macdSeries" :macdOptions="macdChartOptions"
      class="mb-4" />

    <!-- Report List -->
    <ReportList :completedSteps="completedSteps" class="mb-4" />

    <!-- Loading Indicator -->
    <div v-if="loading && workflow.length === 0" class="text-center py-8">
      <i class="pi pi-spin pi-spinner text-4xl text-blue-500 mb-4"></i>
      <p class="text-gray-600 dark:text-gray-400">載入分析詳情中...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { marked } from 'marked'
import Card from 'primevue/card'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { useWorkflow } from '@/composables/useWorkflow'
import { useChart } from '@/composables/useChart'
import { exportToPDF } from '@/utils/pdfExport'
import WorkflowProgress from '@/components/analysis/WorkflowProgress.vue'
import { SummaryCard } from '@/components/analysis'
import StockChart from '@/components/charts/StockChart.vue'
import RSIChart from '@/components/charts/RSIChart.vue'
import ATRChart from '@/components/charts/ATRChart.vue'
import MACDChart from '@/components/charts/MACDChart.vue'
import ReportList from '@/components/analysis/ReportList.vue'
import { useHistoryStore } from '@/stores/historyStore'
import {
  formatDateTime,
  getRiskLevelSeverity,
  formatDate,
  formatRiskLevel,
  getProposalSeverity
} from '@/utils/analysisDisplayHelpers'
import { useToast } from '@/composables/useToast'
import { useErrorHandler } from '@/composables/useErrorHandler'

// Configure marked
marked.setOptions({
  breaks: true,
  gfm: true
})

// Route and Router
const route = useRoute()
const router = useRouter()

// Stores
const historyStore = useHistoryStore()

// Composables
const {
  workflow,
  analysisMetaInfo,
  loading,
  currentRequestId,
  status,
  completedSteps,
  progress,
  connectSSE,
  disconnectSSE,
  reset
} = useWorkflow()

const { chartSeries, rsiSeries, atrSeries, macdSeries, chartOptions, rsiChartOptions, atrChartOptions, macdChartOptions } = useChart(workflow, computed(() => analysisMetaInfo.ticker || '未知'))
const toast = useToast()
const { handleError } = useErrorHandler()

// Local state
const exporting = ref(false)
const stockChartRef = ref<any>(null)
const rsiChartRef = ref<any>(null)
const atrChartRef = ref<any>(null)
const macdChartRef = ref<any>(null)

// Get requestId from route params
const requestId = route.params.requestId as string

// Initialize page
onMounted(async () => {
  console.log('AnalysisDetailPage mounted, connecting to request:', requestId)

  // Connect to SSE for real-time updates
  connectSSE(requestId)

  // Set current request ID
  currentRequestId.value = requestId
})

// Handle page leave - disconnect SSE and reset state
onBeforeRouteLeave(() => {
  console.log('AnalysisDetailPage leaving, resetting workflow state for request:', requestId)
  reset()
})

// Navigation functions
function goBack() {
  router.back()
}

function refreshPage() {
  // Refresh the current page - this will reconnect SSE
  window.location.reload()
}

// Export function
async function handleExport() {
  exporting.value = true
  try {
    await exportToPDF(
      analysisMetaInfo,
      workflow.value,
      stockChartRef.value?.chartElement,
      rsiChartRef.value?.chartElement,
      atrChartRef.value?.chartElement,
      macdChartRef.value?.chartElement
    )
    toast.success('匯出成功', 'PDF 報告已下載')
  } catch (error) {
    console.error('Export failed:', error)
    toast.error('匯出失敗', error instanceof Error ? error.message : '無法匯出 PDF 報告')
  } finally {
    exporting.value = false
  }
}

async function handleRetry() {
  if (!requestId) return

  try {
    // 保存原始錯誤訊息
    const originalError = analysisMetaInfo.error

    // 立即清空錯誤訊息,改善用戶體驗
    analysisMetaInfo.error = null

    // Call store action with requestId
    await historyStore.reAnalyze({
      requestId: requestId,
      status: status.value
    } as any)

    // Reconnect SSE to pick up new progress
    disconnectSSE()
    setTimeout(() => connectSSE(requestId), 500)

    toast.success('重新分析', '已開始重新分析')
  } catch (err) {
    console.error('Failed to retry:', err)

    // 恢復錯誤訊息 - 使用新的錯誤訊息
    analysisMetaInfo.error = err instanceof Error ? err.message : '無法啟動重新分析'

    handleError(err, { defaultTitle: '重新分析失敗' })
  }
}
</script>
