/**
 * 歷史查詢記錄狀態管理
 * 使用 Pinia 管理歷史查詢數據、載入狀態和錯誤處理
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { API_BASE_URL } from '@/config/api'
import dayjs from 'dayjs'

export interface RequestData {
  requestId: string
  ticker: string
  tradingDateStr: string
  marketType: string
  status: string
  progress: number
  createdAt: string
}

export const useHistoryStore = defineStore('history', () => {
  // 狀態
  const requests = ref<RequestData[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // 計算屬性
  const completedRequests = computed(() =>
    requests.value.filter(req => req.status === 'completed')
  )

  const pendingRequests = computed(() =>
    requests.value.filter(req => req.status === 'pending' || req.status === 'processing')
  )

  const failedRequests = computed(() =>
    requests.value.filter(req => req.status === 'failed')
  )

  // 動作
  async function fetchRequests() {
    loading.value = true
    error.value = null

    try {
      // TODO: 替換為實際 API 調用
      // const response = await fetch(`${API_BASE_URL}/requests`)
      // if (!response.ok) throw new Error('Failed to fetch requests')
      // requests.value = await response.json()

      // 臨時使用模擬數據
      await new Promise(resolve => setTimeout(resolve, 2500)) // 模擬 API 延遲

      const mockData = [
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
        },
        {
          requestId: 'req-003',
          ticker: 'AAPL',
          tradingDateStr: '2025-11-26',
          marketType: 'US',
          status: 'failed',
          progress: 0,
          createdAt: '2025-11-26T14:20:00Z'
        }
      ]

      // 直接替換數據，保持簡單
      requests.value = [...mockData]
      console.log('載入歷史記錄，共', requests.value.length, '筆記錄')
    } catch (err) {
      error.value = err instanceof Error ? err.message : '載入歷史記錄失敗'
      console.error('Failed to fetch requests:', err)
    } finally {
      loading.value = false
    }
  }

  async function reAnalyze(request: RequestData) {
    if (request.status === 'processing') return

    const reqIndex = requests.value.findIndex(r => r.requestId === request.requestId)
    if (reqIndex === -1) return

    try {
      // 更新狀態為處理中
      requests.value[reqIndex]!.status = 'processing'
      requests.value[reqIndex]!.progress = 0

      // TODO: 調用重新分析 API
      // const response = await fetch(`${API_BASE_URL}/requests/${request.requestId}/reanalyze`, {
      //   method: 'POST'
      // })
      // if (!response.ok) throw new Error('Failed to re-analyze')

      // 模擬重新分析過程
      await new Promise(resolve => setTimeout(resolve, 2000))

      // 更新狀態為完成
      requests.value[reqIndex]!.status = 'completed'
      requests.value[reqIndex]!.progress = 100
    } catch (err) {
      // 更新狀態為失敗
      requests.value[reqIndex]!.status = 'failed'
      requests.value[reqIndex]!.progress = 0

      error.value = err instanceof Error ? err.message : '重新分析失敗'
      console.error('Failed to re-analyze:', err)
    }
  }

  function clearError() {
    error.value = null
  }

  function reset() {
    requests.value = []
    loading.value = false
    error.value = null
  }

  return {
    // 狀態
    requests,
    loading,
    error,

    // 計算屬性
    completedRequests,
    pendingRequests,
    failedRequests,

    // 動作
    fetchRequests,
    reAnalyze,
    clearError,
    reset,
  }
})