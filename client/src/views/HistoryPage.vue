<template>
  <div class="p-4 max-w-7xl mx-auto">
    <Card>
      <template #title>
        <h1 class="text-2xl font-bold text-primary">歷史查詢記錄</h1>
      </template>

      <template #content>
        <DataTable :value="requests" :loading="loading" paginator :rows="10" :rowsPerPageOptions="[5, 10, 25]"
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
              <i class="pi pi-inbox text-4xl text-gray-400 mb-4"></i>
              <p class="text-gray-600">尚未有查詢記錄</p>
            </div>
          </template>

          <Column field="ticker" header="股票代碼" sortable style="width: 120px">
            <template #body="slotProps">
              <span class="font-mono font-bold">{{ slotProps.data.ticker }}</span>
            </template>
          </Column>

          <Column field="tradingDateStr" header="交易日期" sortable style="width: 120px">
            <template #body="slotProps">
              {{ slotProps.data.tradingDateStr }}
            </template>
          </Column>

          <Column field="marketType" header="市場" sortable style="width: 100px">
            <template #body="slotProps">
              <Tag :value="getMarketTypeLabel(slotProps.data.marketType)"
                :severity="getMarketTypeSeverity(slotProps.data.marketType)" />
            </template>
          </Column>

          <Column field="status" header="狀態" sortable style="width: 100px">
            <template #body="slotProps">
              <Tag :value="getStatusLabel(slotProps.data.status)"
                :severity="getStatusSeverity(slotProps.data.status)" />
            </template>
          </Column>

          <Column field="progress" header="進度" style="width: 100px">
            <template #body="slotProps">
              <ProgressBar :value="slotProps.data.progress" :showValue="false" style="height: 6px" />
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
                v-tooltip="'查看詳情'" />
              <Button icon="pi pi-refresh" text rounded severity="success" @click="reAnalyze(slotProps.data)"
                v-tooltip="'重新分析'" :disabled="slotProps.data.status === 'processing'" />
            </template>
          </Column>
        </DataTable>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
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

interface RequestData {
  requestId: string
  ticker: string
  tradingDateStr: string
  marketType: string
  status: string
  progress: number
  createdAt: string
}

const requests = ref<RequestData[]>([])
const loading = ref(false)
const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

// Mock data for now - in real app, fetch from API
const mockRequests: RequestData[] = [
  {
    requestId: 'req-001',
    ticker: 'NVDA',
    tradingDateStr: '2025-11-27',
    marketType: 'US',
    status: 'completed',
    progress: 100,
    createdAt: '2025-11-27T10:30:00Z'
  },
  {
    requestId: 'req-002',
    ticker: '2330',
    tradingDateStr: '2025-11-27',
    marketType: 'TW',
    status: 'processing',
    progress: 65,
    createdAt: '2025-11-27T11:15:00Z'
  }
]

onMounted(() => {
  loadRequests()
})

async function loadRequests() {
  loading.value = true
  try {
    // TODO: Replace with actual API call
    requests.value = mockRequests
  } catch (error) {
    console.error('Failed to load requests:', error)
  } finally {
    loading.value = false
  }
}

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

function formatDate(dateString: string): string {
  return dayjs(dateString).format('YYYY-MM-DD HH:mm')
}

function viewRequest(request: RequestData) {
  // TODO: Navigate to analysis page with this request data
  console.log('View request:', request)
}

function reAnalyze(request: RequestData) {
  // TODO: Trigger re-analysis for this request
  console.log('Re-analyze:', request)
}
</script>