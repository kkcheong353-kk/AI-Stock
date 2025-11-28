<template>
  <div class="p-4 max-w-7xl mx-auto">
    <!-- Page Header -->
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-primary">分析詳情</h1>
        <p class="text-gray-600 mt-1">
          請求 ID: {{ $route.params.requestId }}
          <span v-if="currentTicker" class="ml-2">• 股票代碼: {{ currentTicker }}</span>
        </p>
      </div>
      <div class="flex gap-2">
        <Button label="返回" icon="pi pi-arrow-left" @click="goBack" severity="secondary" />
        <Button label="重新整理" icon="pi pi-refresh" @click="refreshPage" severity="info" />
      </div>
    </div>

    <!-- Error Display -->
    <Card v-if="globalInfo.error" class="mb-4 bg-red-50">
      <template #content>
        <div class="text-red-600">
          <i class="pi pi-exclamation-triangle mr-2"></i>
          {{ globalInfo.error }}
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
    <SummaryCard v-if="globalInfo.totalTokenUsage" :tokenUsage="globalInfo.totalTokenUsage"
      :duration="globalInfo.totalDuration" class="mb-4" />

    <!-- Charts -->
    <StockChart v-if="chartSeries.length > 0" ref="stockChartRef" :ticker="currentTicker" :chartSeries="chartSeries"
      class="mb-4" />
    <RSIChart v-if="rsiSeries.length > 0" :rsiSeries="rsiSeries" class="mb-4" />
    <ATRChart v-if="atrSeries.length > 0" :atrSeries="atrSeries" class="mb-4" />

    <!-- Report List -->
    <ReportList :completedSteps="completedSteps" class="mb-4" />

    <!-- Loading Indicator -->
    <div v-if="loading && workflow.length === 0" class="text-center py-8">
      <i class="pi pi-spin pi-spinner text-4xl text-blue-500 mb-4"></i>
      <p class="text-gray-600">載入分析詳情中...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { marked } from 'marked'
import Card from 'primevue/card'
import Button from 'primevue/button'
import { useWorkflow } from '@/composables/useWorkflow'
import { useChart } from '@/composables/useChart'
import { exportToPDF } from '@/utils/pdfExport'
import WorkflowProgress from '@/components/analysis/WorkflowProgress.vue'
import { SummaryCard } from '@/components/analysis'
import StockChart from '@/components/charts/StockChart.vue'
import RSIChart from '@/components/charts/RSIChart.vue'
import ATRChart from '@/components/charts/ATRChart.vue'
import ReportList from '@/components/analysis/ReportList.vue'

// Configure marked
marked.setOptions({
  breaks: true,
  gfm: true
})

// Route and Router
const route = useRoute()
const router = useRouter()

// Composables
const {
  workflow,
  globalInfo,
  loading,
  currentRequestId,
  status,
  completedSteps,
  progress,
  connectSSE,
  disconnectSSE,
  reset
} = useWorkflow()

const { chartSeries, rsiSeries, atrSeries } = useChart(workflow)

// Local state
const currentTicker = ref('')
const currentDate = ref<Date>(new Date())
const exporting = ref(false)
const stockChartRef = ref<any>(null)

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

// Handle page leave - disconnect SSE
onBeforeRouteLeave(() => {
  console.log('AnalysisDetailPage leaving, disconnecting SSE for request:', requestId)
  disconnectSSE()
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
      currentTicker.value,
      currentDate.value,
      workflow.value,
      globalInfo,
      stockChartRef.value?.chartElement
    )
  } catch (error) {
    console.error('Export failed:', error)
  } finally {
    exporting.value = false
  }
}
</script>