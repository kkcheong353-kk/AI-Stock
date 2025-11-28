<template>
  <div class="p-4 max-w-7xl mx-auto">
    <Card>
      <template #title>
        <div class="flex items-center justify-between">
          <h1 class="text-2xl font-bold text-primary">歷史查詢記錄</h1>
          <Button icon="pi pi-refresh" text rounded severity="secondary" @click="refreshData" :disabled="loading"
            v-tooltip.top="'重載數據'" />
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
                <p class="text-gray-600">載入資料中...</p>
              </div>
              <div v-else>
                <i class="pi pi-inbox text-4xl text-gray-400 mb-4"></i>
                <p class="text-gray-600">尚未有查詢記錄</p>
              </div>
            </div>
          </template>

          <Column field="marketType" header="市場" sortable style="width: 100px">
            <template #body="slotProps">
              <Tag :value="getMarketTypeLabel(slotProps.data.marketType)"
                :severity="getMarketTypeSeverity(slotProps.data.marketType)" />
            </template>
          </Column>

          <Column field="ticker" header="代碼" sortable style="width: 120px">
            <template #body="slotProps">
              <span class="font-mono font-bold">{{ slotProps.data.ticker }}</span>
            </template>
          </Column>

          <Column field="tradingDateStr" header="交易日期" sortable style="width: 120px">
            <template #body="slotProps">
              {{ slotProps.data.tradingDateStr }}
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
              <span v-else class="text-gray-400">-</span>
            </template>
          </Column>

          <Column field="riskLevel" header="風險" sortable style="width: 100px">
            <template #body="slotProps">
              <div v-if="slotProps.data.riskLevel !== null && slotProps.data.riskLevel !== undefined"
                class="flex items-center gap-2">
                <span :class="getRiskLevelColorClass(slotProps.data.riskLevel)">{{ slotProps.data.riskLevel }}</span>
              </div>
              <span v-else class="text-gray-400">-</span>
            </template>
          </Column>

          <Column field="createdAt" header="查詢時間" sortable style="width: 160px">
            <template #body="slotProps">
              {{ formatDate(slotProps.data.createdAt) }}
            </template>
          </Column>

          <Column header="操作" style="width: 120px">
            <template #body="slotProps">
              <Button icon="pi pi-eye" text rounded severity="info" @click="viewRequest(slotProps.data)"
                v-tooltip="'查看詳情'" :disabled="loading" />
              <Button icon="pi pi-refresh" text rounded severity="success" @click="reAnalyze(slotProps.data)"
                v-tooltip="'重新分析'" :disabled="loading || slotProps.data.status === 'processing'" />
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
import { ref, onMounted, watch } from 'vue'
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
import dayjs from 'dayjs'
import { LoadingIndicator } from '@/components/ui'

// 使用歷史查詢 store
const historyStore = useHistoryStore()
const router = useRouter()

// 從 store 獲取響應式數據
const { requests, loading, error } = storeToRefs(historyStore)

const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

onMounted(() => {
  console.log('HistoryPage mounted, fetching requests...')
  historyStore.fetchRequests()
})

// 監視數據變化以確保響應式更新
watch(requests, (newRequests) => {
  console.log('Requests updated:', newRequests.length, 'items')
}, { immediate: true })

watch(loading, (newLoading) => {
  console.log('Loading state changed:', newLoading)
})

function getMarketTypeLabel(marketType: string): string {
  const labels: Record<string, string> = {
    'US': '美股',
    'HK': '港股',
    'TW': '台股'
  }
  return labels[marketType] || marketType
}

function getMarketTypeSeverity(marketType: string): string {
  const severities: Record<string, string> = {
    'US': 'success',
    'HK': 'warning',
    'TW': 'info'
  }
  return severities[marketType] || 'secondary'
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    'pending': '等待中',
    'processing': '處理中',
    'completed': '已完成',
    'failed': '失敗'
  }
  return labels[status] || status
}

function getStatusSeverity(status: string): string {
  const severities: Record<string, string> = {
    'pending': 'secondary',
    'processing': 'info',
    'completed': 'success',
    'failed': 'danger'
  }
  return severities[status] || 'secondary'
}

function getProposalSeverity(proposal: string): string {
  const severities: Record<string, string> = {
    '買入': 'success',
    '持有': 'warning',
    '賣出': 'danger'
  }
  return severities[proposal] || 'secondary'
}

function getRiskLevelColorClass(risk: number): string {
  if (risk >= 70) return 'text-red-500 font-bold'
  if (risk >= 40) return 'text-orange-500 font-bold'
  return 'text-green-500 font-bold'
}

function formatDate(dateString: string): string {
  return dayjs(dateString).format('YYYY-MM-DD HH:mm')
}

function viewRequest(request: RequestData) {
  // Navigate to analysis detail page
  router.push(`/analysis/${request.requestId}`)
}

function reAnalyze(request: RequestData) {
  historyStore.reAnalyze(request)
}

function refreshData() {
  console.log('手動重新載入歷史記錄...')
  historyStore.fetchRequests()
}
</script>