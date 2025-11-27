<template>
  <div class="p-4 max-w-7xl mx-auto">
    <!-- Analysis Form -->
    <AnalysisForm :loading="loading" @analyze="handleAnalyze" />

    <!-- Error Display -->
    <Card v-if="globalInfo.error" class="mt-4 bg-red-50">
      <template #content>
        <div class="text-red-600">
          <i class="pi pi-exclamation-triangle mr-2"></i>
          {{ globalInfo.error }}
        </div>
      </template>
    </Card>

    <!-- Export Button -->
    <div v-if="workflow.length > 0" class="flex justify-end mt-4">
      <Button label="匯出 PDF" icon="pi pi-file-pdf" @click="handleExport" :loading="exporting" :disabled="loading" severity="secondary" />
    </div>

    <!-- Workflow Progress -->
    <WorkflowProgress v-if="workflow.length > 0" :workflow="workflow" :progress="progress" :status="status"
      class="mt-4" />

    <!-- Summary Card -->
    <SummaryCard v-if="globalInfo.totalTokenUsage" :tokenUsage="globalInfo.totalTokenUsage"
      :duration="globalInfo.totalDuration" class="mt-4" />

    <!-- Charts -->
    <StockChart v-if="chartSeries.length > 0" ref="stockChartRef" :ticker="currentTicker" :chartSeries="chartSeries"
      class="mt-4" />
    <RSIChart v-if="rsiSeries.length > 0" :rsiSeries="rsiSeries" class="mt-4" />
    <ATRChart v-if="atrSeries.length > 0" :atrSeries="atrSeries" class="mt-4" />

    <!-- Report List -->
    <ReportList :completedSteps="completedSteps" class="mt-4" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { marked } from 'marked'
import Card from 'primevue/card'
import Button from 'primevue/button'
import { useWorkflow } from '@/composables/useWorkflow'
import { useAnalysis } from '@/composables/useAnalysis'
import { useChart } from '@/composables/useChart'
import { exportToPDF } from '@/utils/pdfExport'
import AnalysisForm from '@/components/analysis/AnalysisForm.vue'
import WorkflowProgress from '@/components/analysis/WorkflowProgress.vue'
import SummaryCard from '@/components/layout/SummaryCard.vue'
import StockChart from '@/components/charts/StockChart.vue'
import RSIChart from '@/components/charts/RSIChart.vue'
import ATRChart from '@/components/charts/ATRChart.vue'
import ReportList from '@/components/analysis/ReportList.vue'

// Configure marked
marked.setOptions({
  breaks: true,
  gfm: true
})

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
  reset
} = useWorkflow()

const { startAnalysis } = useAnalysis()
const { chartSeries, rsiSeries, atrSeries } = useChart(workflow)

// Track current ticker
const currentTicker = ref('')
const currentDate = ref<Date>(new Date())
const exporting = ref(false)
const stockChartRef = ref<any>(null)

// Handle analysis request
async function handleAnalyze(ticker: string, date: Date, marketType: string) {
  loading.value = true
  reset()
  currentTicker.value = ticker
  currentDate.value = date

  try {
    const result = await startAnalysis(ticker, date, marketType)
    currentRequestId.value = result.requestId
    workflow.value = result.workflow

    // Connect to SSE for real-time updates
    connectSSE(result.requestId)
  } catch (error) {
    globalInfo.error = (error as Error).message
    loading.value = false
  }
}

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
