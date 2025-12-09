<template>
  <div class="p-4 max-w-7xl mx-auto">
    <Card>
      <template #title>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <h1 class="text-2xl font-bold text-primary dark:text-blue-400">歷史查詢記錄</h1>
            <!-- Connection Status Indicator -->
            <Tag v-if="isConnected" value="即時更新" severity="success" icon="pi pi-check-circle" />
            <Tag v-else-if="isReconnecting" value="重新連線中..." severity="warn" icon="pi pi-spin pi-spinner" />
            <Tag v-else-if="requests.some(r => ['pending', 'processing'].includes(r.status))" value="連線中斷"
              severity="danger" icon="pi pi-times-circle" v-tooltip.top="sseError || '連線意外中斷'" />
            <Tag v-else value="已自動斷線" severity="secondary" icon="pi pi-pause-circle"
              v-tooltip.top="'無進行中的分析，已自動斷開以節省資源'" />
          </div>
          <Button icon="pi pi-refresh" text rounded severity="secondary" @click="refreshData" :disabled="loading"
            v-tooltip.top="'手動重載'" />
        </div>
      </template>

      <template #content>
        <DataTable :value="requests" paginator :rows="10" :rowsPerPageOptions="[5, 10, 25]"
          tableStyle="min-width: 50rem" sortMode="multiple" removableSort
          :globalFilterFields="['ticker', 'tradingDateStr', 'marketType', 'status']">
          <template #header>
            <div class="flex justify-between items-center">
              <h2 class="text-lg font-semibold">查詢歷史</h2>
              <IconField iconPosition="left">
                <InputIcon class="pi pi-search" />
                <InputText v-model="filters['global'].value" placeholder="全域搜尋" />
              </IconField>
            </div>
          </template>

          <template #empty>
            <div class="text-center py-8">
              <div v-if="loading">
                <i class="pi pi-spin pi-spinner text-4xl text-blue-500 mb-4"></i>
                <p class="text-gray-600 dark:text-gray-400">載入資料中...</p>
              </div>
              <div v-else>
                <i class="pi pi-inbox text-4xl text-gray-400 mb-4"></i>
                <p class="text-gray-600 dark:text-gray-400">尚未有查詢記錄</p>
              </div>
            </div>
          </template>

          <Column field="marketType" header="市場" sortable style="width: 100px">
            <template #body="slotProps">
              <Tag :value="getMarketLabel(slotProps.data.marketType)"
                :severity="getMarketSeverity(slotProps.data.marketType)" />
            </template>
          </Column>

          <Column field="ticker" header="代碼" sortable style="width: 120px">
            <template #body="slotProps">
              <span class="font-mono font-bold">{{ slotProps.data.ticker || '未指定' }}</span>
            </template>
          </Column>

          <Column field="tradingDateStr" header="交易日期" sortable style="width: 120px">
            <template #body="slotProps">
              {{ slotProps.data.tradingDateStr || '未指定' }}
            </template>
          </Column>

          <Column field="status" header="狀態" sortable style="width: 100px" bodyStyle="text-align:center">
            <template #body="slotProps">
              <div v-if="slotProps.data.status === 'processing'">
                <ProgressBar :value="slotProps.data.progress" :showValue="false" style="height: 8px" />
              </div>
              <Tag v-else :value="getStatusLabel(slotProps.data.status)"
                :severity="getStatusSeverity(slotProps.data.status)" />
            </template>
          </Column>

          <Column field="proposal" header="建議" sortable style="width: 100px">
            <template #body="slotProps">
              <Tag v-if="slotProps.data.proposal" :value="slotProps.data.proposal"
                :severity="getProposalSeverity(slotProps.data.proposal)" />
              <span v-else class="text-gray-400 dark:text-gray-500">-</span>
            </template>
          </Column>

          <Column field="riskLevel" header="風險" sortable style="width: 100px">
            <template #body="slotProps">
              <Tag v-if="slotProps.data.riskLevel !== null && slotProps.data.riskLevel !== undefined"
                :value="formatRiskLevel(slotProps.data.riskLevel)"
                :severity="getRiskLevelSeverity(slotProps.data.riskLevel)" />
              <span v-else class="text-gray-400 dark:text-gray-500">-</span>
            </template>
          </Column>

          <Column field="createdAt" header="查詢時間" sortable style="width: 160px">
            <template #body="slotProps">
              {{ formatDateTime(slotProps.data.createdAt) }}
            </template>
          </Column>

          <Column header="操作" style="width: 120px">
            <template #body="slotProps">
              <div class="flex gap-2">
                <Button icon="pi pi-eye" severity="secondary" text rounded v-tooltip.top="'查看詳情'"
                  @click="viewRequest(slotProps.data)" />
                <Button v-if="slotProps.data.status === 'failed'" icon="pi pi-refresh" text rounded severity="success"
                  @click="reAnalyze(slotProps.data)" v-tooltip.top="'重新分析'" :disabled="loading" />
                <Button icon="pi pi-trash" severity="danger" text rounded v-tooltip.top="'刪除'"
                  :disabled="slotProps.data.status === 'processing'" @click="confirmDelete(slotProps.data)" />
              </div>
            </template>
          </Column>
        </DataTable>
      </template>
    </Card>

    <!-- 全域 Loading 指示器 -->
    <LoadingIndicator :visible="loading" title="載入歷史記錄" message="正在獲取查詢歷史..." />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useHistoryStore, type RequestData } from '@/stores/historyStore'
import { storeToRefs } from 'pinia'
import Card from 'primevue/card'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import ProgressBar from 'primevue/progressbar'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import { FilterMatchMode } from '@primevue/core/api'
import { LoadingIndicator } from '@/components/ui'
import {
  getStatusLabel,
  getStatusSeverity,
  getProposalSeverity,
  getRiskLevelSeverity,
  formatRiskLevel,
  formatDateTime
} from '@/utils/analysisDisplayHelpers'
import { useMarketConfig } from '@/composables/useMarketConfig'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { useToast } from '@/composables/useToast'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useUserRequestsStream } from '@/composables/useUserRequestsStream'

// 使用歷史查詢 store
const historyStore = useHistoryStore()
const router = useRouter()
const { confirm } = useConfirmDialog()
const toast = useToast()
const { handleError } = useErrorHandler()
const { getMarketLabel, getMarketSeverity } = useMarketConfig()

// SSE Stream
const { connect, disconnect, isConnected, isReconnecting, error: sseError } = useUserRequestsStream()

// 從 store 獲取響應式數據
const { requests, loading, error } = storeToRefs(historyStore)

const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

onMounted(async () => {
  console.log('HistoryPage mounted')

  // Connect to SSE for real-time updates (and initial data fetch)
  connect()
})

// Auto-reconnect when active requests appear
watch(
  requests,
  (newRequests) => {
    const hasActive = newRequests.some(r => ['pending', 'processing'].includes(r.status))
    if (hasActive && !isConnected.value) {
      console.log('🔄 Detected active requests, reconnecting SSE')
      connect()
    }
  },
  { deep: true }
)

onUnmounted(() => {
  disconnect()
})

// 監視數據變化以確保響應式更新
watch(requests, (newRequests) => {
  console.log('Requests updated:', newRequests.length, 'items')
}, { immediate: true })

watch(loading, (newLoading) => {
  console.log('Loading state changed:', newLoading)
})

function viewRequest(request: RequestData) {
  // Navigate to analysis detail page
  router.push(`/analysis/${request.requestId}`)
}

async function reAnalyze(request: RequestData) {
  try {
    await historyStore.reAnalyze(request)
    toast.success('重新分析', '已開始重新分析')
  } catch (err) {
    handleError(err, { defaultTitle: '重新分析失敗' })
  }
}

async function refreshData() {
  console.log('手動重新載入歷史記錄...')
  try {
    await historyStore.fetchRequests()
  } catch (err) {
    handleError(err, { defaultTitle: '重新載入失敗' })
  }
}

async function confirmDelete(request: RequestData) {
  await confirm({
    title: '確認刪除',
    message: `確定要刪除此分析記錄嗎?`,
    details: `股票: ${request.ticker} | 日期: ${request.tradingDateStr}`,
    confirmLabel: '刪除',
    cancelLabel: '取消',
    severity: 'danger',
    onConfirm: async () => {
      await handleDelete(request.requestId)
    }
  })
}

async function handleDelete(requestId: string) {
  try {
    await historyStore.deleteRequest(requestId)
    toast.success('刪除成功', '分析記錄已刪除')
  } catch (err) {
    handleError(err, { defaultTitle: '刪除失敗' })
  }
}
</script>
