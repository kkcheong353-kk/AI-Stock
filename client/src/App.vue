<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import DatePicker from 'primevue/datepicker'
import Button from 'primevue/button'
import Fieldset from 'primevue/fieldset'
import ProgressSpinner from 'primevue/progressspinner'
import ProgressBar from 'primevue/progressbar'
import VueMarkdown from 'vue-markdown-render'
import html2pdf from 'html2pdf.js'
import html2canvas from 'html2canvas'
import { marked } from 'marked'
import VueApexCharts from 'vue3-apexcharts'
import dayjs from 'dayjs'
import DynamicJsonTable from './components/DynamicJsonTable.vue'
import NewsDataTable from './components/NewsDataTable.vue'

// 配置 marked 選項
marked.setOptions({
  breaks: true,
  gfm: true
})

const ticker = ref(import.meta.env.PROD ? '' : 'NVDA')
const date = ref<Date | null>(new Date())
const selectedMarket = ref('US')
const loading = ref(false)
const currentRequestId = ref<string | null>(null)
const chartRef = ref()
const pdfExportLoading = ref(false)

interface AnalysisMetadata {
  duration: number
  tokenUsage: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  finishReason: string
  avgLogprobs: string
}

interface AnalysisResult {
  content: string
  metadata: AnalysisMetadata
  rawData?: {
    stockData?: string
    indicators?: string
    companyNews?: string
    globalNews?: string
    fundamentals?: string
    balanceSheet?: string
    cashflow?: string
    incomeStatement?: string
  }
}

interface AnalysisState {
  marketReport: AnalysisResult | null
  newsReport: AnalysisResult | null
  fundamentalsReport: AnalysisResult | null
  bullReports: AnalysisResult[]
  bearReports: AnalysisResult[]
  investmentPlan: AnalysisResult | null
  traderDecision: AnalysisResult | null
  riskyReports: AnalysisResult[]
  safeReports: AnalysisResult[]
  neutralReports: AnalysisResult[]
  riskAssessment: AnalysisResult | null
  error: string | null
  totalDuration: number | null
  totalTokenUsage: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  } | null
}

interface ProgressState {
  market: 'idle' | 'processing' | 'completed'
  news: 'idle' | 'processing' | 'completed'
  fundamentals: 'idle' | 'processing' | 'completed'
  bull: 'idle' | 'processing' | 'completed'
  bear: 'idle' | 'processing' | 'completed'
  researchManager: 'idle' | 'processing' | 'completed'
  trader: 'idle' | 'processing' | 'completed'
  riskyAnalyst: 'idle' | 'processing' | 'completed'
  safeAnalyst: 'idle' | 'processing' | 'completed'
  neutralAnalyst: 'idle' | 'processing' | 'completed'
  riskJudge: 'idle' | 'processing' | 'completed'
}

const analysis = reactive<AnalysisState>({
  marketReport: null,
  newsReport: null,
  fundamentalsReport: null,
  bullReports: [],
  bearReports: [],
  investmentPlan: null,
  traderDecision: null,
  riskyReports: [],
  safeReports: [],
  neutralReports: [],
  riskAssessment: null,
  error: null,
  totalDuration: null,
  totalTokenUsage: null
})

const progress = reactive<ProgressState>({
  market: 'idle',
  news: 'idle',
  fundamentals: 'idle',
  bull: 'idle',
  bear: 'idle',
  researchManager: 'idle',
  trader: 'idle',
  riskyAnalyst: 'idle',
  safeAnalyst: 'idle',
  neutralAnalyst: 'idle',
  riskJudge: 'idle'
})

// Computed properties for chart optimization
const chartSeries = computed(() => {
  const series: any[] = []
  
  // 添加技術指標
  if (analysis.marketReport?.rawData?.indicators) {
    const indicators = parseIndicatorsForChart(analysis.marketReport.rawData.indicators)
    
    if (indicators.close_10_ema) {
      series.push({
        data: indicators.close_10_ema,
        name: '10日EMA',
        type: 'line',
        color: '#6b7280',  // 灰色
        strokeWidth: 1,
        dashArray: [2, 2],  // 點線
        lineCap: 'round',
        opacity: 0.5,
        showInLegend: true
      })
    }
    
    if (indicators.close_50_sma) {
      series.push({
        data: indicators.close_50_sma,
        name: '50日SMA',
        type: 'line',
        color: '#f97316',  // 橙色
        strokeWidth: 1,
        dashArray: 0,  // 實線
        lineCap: 'round',
        opacity: 0.5,
        showInLegend: true
      })
    }
    
    if (indicators.close_200_sma) {
      series.push({
        data: indicators.close_200_sma,
        name: '200日SMA',
        type: 'line',
        color: '#dc2626',  // 紅色
        strokeWidth: 1,
        dashArray: [5, 5],  // 虛線
        lineCap: 'round',
        opacity: 0.5,
        showInLegend: true
      })
    }
    
    // 添加布林帶中線
    if (indicators.boll) {
      series.push({
        data: indicators.boll,
        name: '布林帶中線',
        type: 'line',
        color: '#2196f3',
        strokeWidth: 1,
        dashArray: [10, 5, 2, 5],  // 自定義虛線模式
        lineCap: 'round',
        showInLegend: true
      })
    }
    
    // 添加布林帶區域（如果有上軌和下軌）
    if (indicators.boll_ub && indicators.boll_lb) {
      // 創建布林帶區域數據
      const bollBandData = indicators.boll_ub.map((point, index) => ({
        x: point.x,
        y: [indicators.boll_lb![index]?.y || point.y, point.y]
      }))
      
      series.push({
        data: bollBandData,
        name: '布林帶通道',
        type: 'rangeArea',
        fillColor: '#e3f2fd',
        strokeWidth: 0,
        opacity: 0.9  // 添加 opacity 屬性
      })
    }
  }
  
  // 最後添加 candlestick
  series.push({ 
    data: parseStockDataForChart(analysis.marketReport?.rawData?.stockData || ''), 
    name: '價格',
    type: 'candlestick'
  })
  
  return series
})

const chartOptions = computed(() => {
  return {
    chart: {
      type: 'candlestick',
      height: 400,
      id: 'main-chart',
      toolbar: {
        show: true,
        tools: {
          download: true,
          selection: true,
          zoom: true,
          zoomin: true,
          zoomout: true,
          pan: true,
          reset: true
        }
      }
    },
    colors: chartSeries.value.map(s => s.color || s.fillColor || '#008FFB'), // 從系列屬性動態映射顏色
    stroke: {
      width: chartSeries.value.map(s => s.strokeWidth ?? 1), // 從系列屬性動態映射 stroke 寬度
      curve: 'straight',
      dashArray: chartSeries.value.map(s => s.dashArray ?? 0),  // 虛線模式
      lineCap: chartSeries.value.map(s => s.lineCap ?? 'butt')   // 線條端點樣式
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'left',
      customLegendItems: chartSeries.value.filter(s => s.showInLegend).map(s => s.name),
      onItemHover: {
          highlightDataSeries: true
      },
    },
    title: {
      text: `${ticker.value} 股票價格圖表`,
      align: 'left',
      style: {
        fontSize: '16px',
        fontWeight: 'bold',
        color: '#2563eb'
      }
    },
    xaxis: {
      type: 'datetime',
      labels: {
        format: 'yyyy-MM-dd'
      }
    },
    yaxis: {
      tooltip: {
        enabled: true
      },
      labels: {
        formatter: (value: number) => {
          if (typeof value === 'number' && !isNaN(value)) {
            return value.toFixed(2);
          }
          return '0.00'; // 默認值
        }
      }
    },
    tooltip: {
      enabled: true,
      theme: 'light',
      x: {
        format: 'yyyy-MM-dd HH:mm'
      },
      y: {
        formatter: (value: number) => {
          if (typeof value === 'number' && !isNaN(value)) {
            return `$${value.toFixed(2)}`;
          }
          return '$0.00'; // 默認值
        }
      }
    },
    plotOptions: {
      candlestick: {
        colors: {
          upward: '#10b981', // 漲 - 綠色
          downward: '#ef4444' // 跌 - 紅色
        }
      }
    },
    fill: {
      opacity: chartSeries.value.map(s => s.opacity ?? 1)  // 從系列的 opacity 屬性映射，未定義則使用 1（不透明）
    }
  }
})

const resetAnalysis = () => {
  analysis.marketReport = null
  analysis.newsReport = null
  analysis.fundamentalsReport = null
  analysis.bullReports = []
  analysis.bearReports = []
  analysis.investmentPlan = null
  analysis.traderDecision = null
  analysis.riskyReports = []
  analysis.safeReports = []
  analysis.neutralReports = []
  analysis.riskAssessment = null
  analysis.error = null
  analysis.totalDuration = null
  analysis.totalTokenUsage = null

  progress.market = 'idle'
  progress.news = 'idle'
  progress.fundamentals = 'idle'
  progress.bull = 'idle'
  progress.bear = 'idle'
  progress.researchManager = 'idle'
  progress.trader = 'idle'
  progress.riskyAnalyst = 'idle'
  progress.safeAnalyst = 'idle'
  progress.neutralAnalyst = 'idle'
  progress.riskJudge = 'idle'
}

const analyze = () => {
  if (!ticker.value || !date.value || !selectedMarket.value) {
    alert('請輸入股票代碼、日期和選擇市場類型')
    return
  }
  const dateForAnalysis = new Date(date.value)
  dateForAnalysis.setHours(0, 0, 0, 0)
  console.log("[analyze] date", date, dateForAnalysis.toISOString().split('T')[0]);

  resetAnalysis()
  loading.value = true
  currentRequestId.value = Date.now().toString(36) + Math.random().toString(36).slice(2)

  const eventSource = new EventSource(`http://localhost:3000/analyze?ticker=${ticker.value}&date=${dateForAnalysis.toISOString().split('T')[0]}&marketType=${selectedMarket.value}&requestId=${currentRequestId.value}`)

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      console.log('Received progress update:', data)

      switch (data.type) {
        case 'market_start':
          progress.market = 'processing'
          break
        case 'market_complete':
          progress.market = 'completed'
          analysis.marketReport = data.data.report
          console.log('📊 [Market Report] Received market report with rawData:', !!data.data.report.rawData)
          if (data.data.report.rawData?.stockData) {
            console.log('📊 [Market Report] Stock data length:', data.data.report.rawData.stockData.length)
            console.log('📊 [Market Report] Stock data preview:', data.data.report.rawData.stockData.slice(0, 100) + '...')
          } else {
            console.log('📊 [Market Report] No stock data available in rawData')
          }
          break
        case 'news_start':
          progress.news = 'processing'
          break
        case 'news_complete':
          progress.news = 'completed'
          analysis.newsReport = data.data.report
          break
        case 'fundamentals_start':
          progress.fundamentals = 'processing'
          break
        case 'fundamentals_complete':
          progress.fundamentals = 'completed'
          analysis.fundamentalsReport = data.data.report
          break
        case 'bull_start':
          progress.bull = 'processing'
          break
        case 'bull_complete':
          progress.bull = 'completed'
          analysis.bullReports.push(data.data.report)
          break
        case 'bear_start':
          progress.bear = 'processing'
          break
        case 'bear_complete':
          progress.bear = 'completed'
          analysis.bearReports.push(data.data.report)
          break
        case 'research_manager_start':
          progress.researchManager = 'processing'
          break
        case 'research_manager_complete':
          progress.researchManager = 'completed'
          analysis.investmentPlan = data.data.report
          break
        case 'trader_start':
          progress.trader = 'processing'
          break
        case 'trader_complete':
          progress.trader = 'completed'
          analysis.traderDecision = data.data.report
          break
        case 'risky_analyst_start':
          progress.riskyAnalyst = 'processing'
          break
        case 'risky_analyst_complete':
          progress.riskyAnalyst = 'completed'
          analysis.riskyReports.push(data.data.report)
          break
        case 'safe_analyst_start':
          progress.safeAnalyst = 'processing'
          break
        case 'safe_analyst_complete':
          progress.safeAnalyst = 'completed'
          analysis.safeReports.push(data.data.report)
          break
        case 'neutral_analyst_start':
          progress.neutralAnalyst = 'processing'
          break
        case 'neutral_analyst_complete':
          progress.neutralAnalyst = 'completed'
          analysis.neutralReports.push(data.data.report)
          break
        case 'risk_judge_start':
          progress.riskJudge = 'processing'
          break
        case 'risk_judge_complete':
          progress.riskJudge = 'completed'
          analysis.riskAssessment = data.data.report
          break
        case 'error':
          analysis.error = data.data.message
          loading.value = false
          eventSource.close()
          break
        case 'complete':
          loading.value = false
          analysis.totalDuration = data.data.totalDuration
          analysis.totalTokenUsage = data.data.totalTokenUsage
          eventSource.close()
          break
      }
    } catch (error) {
      console.error('Error parsing SSE data:', error)
    }
  }

  eventSource.onerror = (error) => {
    console.error('SSE connection error:', error)
    analysis.error = '連接服務器失敗'
    loading.value = false
    eventSource.close()
  }
}

const getProgressValue = () => {
  const steps = Object.values(progress)
  const completed = steps.filter(step => step === 'completed').length
  return Math.round((completed / steps.length) * 100)
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'processing': return 'pi pi-spinner pi-spin'
    case 'completed': return 'pi pi-check-circle text-green-500'
    default: return 'pi pi-circle text-gray-400'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'processing': return '處理中...'
    case 'completed': return '完成'
    default: return '等待中'
  }
}

const formatDuration = (ms: number) => {
  if (ms < 1000) {
    return `${ms}ms`
  } else if (ms < 60000) {
    return `${(ms / 1000).toFixed(1)}s`
  } else {
    const minutes = Math.floor(ms / 60000)
    const seconds = ((ms % 60000) / 1000).toFixed(1)
    return `${minutes}m ${seconds}s`
  }
}

const formatNumber = (num: number) => {
  return num.toLocaleString('zh-TW')
}

// 格式化 JSON 顯示
const formatJson = (jsonString: string) => {
  try {
    const parsed = JSON.parse(jsonString)
    return JSON.stringify(parsed, null, 2)
  } catch (error) {
    return jsonString // 如果解析失敗，返回原始字符串
  }
}

// 修復 Markdown 粗體語法
const normalizeMarkdown = (content: string) => {
  return content
    // 修復粗體語法：確保 **text** 後面有適當分隔
    .replace(/\*\*([^*]+)\*\*/g, (match, text) => {
      // 如果後面沒有空格且不是標點，添加空格
      if (!match.endsWith(' ') && !/[.!?;:，。！？；：]/.test(match.slice(-1))) {
        return `**${text}** `;
      }
      return match;
    })
    // 將單個換行符轉換為雙個換行符以創建段落
    .replace(/(?<!\n)\n(?!\n)/g, '\n\n')
    // 處理其他可能的格式問題
    .replace(/<strong>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b>(.*?)<\/b>/gi, '**$1**');
}

// 解析 CSV 數據為圖表格式
const parseStockDataForChart = (csvData: string) => {
  try {
    const lines = csvData.trim().split('\n')

    if (lines.length < 2) {
      console.warn('⚠️ [Chart] Not enough data lines in CSV (need at least header + 1 data line)')
      return []
    }

    const headers = lines[0]?.split(',')

    if (!headers || headers.length < 5) {
      console.warn('⚠️ [Chart] Invalid headers or not enough columns (need at least 5: timestamp,open,high,low,close)')
      return []
    }

    const data = lines.slice(1).map((line, index) => {
      const values = line.split(',')

      if (values.length < 5) {
        console.warn(`⚠️ [Chart] Line ${index + 1} has insufficient columns:`, values.length)
        return null
      }

      const timestamp = values[0]?.trim()
      const open = values[1]?.trim()
      const high = values[2]?.trim()
      const low = values[3]?.trim()
      const close = values[4]?.trim()

      if (!timestamp || !open || !high || !low || !close) {
        console.warn(`⚠️ [Chart] Line ${index + 1} has missing values:`, { timestamp, open, high, low, close })
        return null
      }

      const parsedData = {
        x: new Date(timestamp).getTime(),
        y: [parseFloat(open), parseFloat(high), parseFloat(low), parseFloat(close)]
      }

      return parsedData
    }).filter(item => item !== null)

    return data
  } catch (error) {
    console.error('❌ [Chart] Error parsing stock data for chart:', error)
    return []
  }
}

// 解析指標數據為圖表格式
const parseIndicatorsForChart = (indicatorsString: string) => {
  const indicators: { [key: string]: { x: number, y: number }[] } = {}
  
  // 按 --- 分割不同指標
  const sections = indicatorsString.split('---').map(section => section.trim())
  
  sections.forEach(section => {
    const lines = section.split('\n').filter(line => line.trim())
    if (lines.length === 0) return
    
    const indicatorName = lines[0]?.replace(':', '').toLowerCase()
    if (!indicatorName) return
    
    const data: { x: number, y: number }[] = []
    
    // 找到數據開始行
    let dataStartIndex = -1
    for (let i = 0; i < lines.length; i++) {
      if (lines[i]?.includes(':')) {
        const parts = lines[i]?.split(':')
        if (parts && parts.length === 2 && parts[1] && !isNaN(parseFloat(parts[1].trim()))) {
          dataStartIndex = i
          break
        }
      }
    }
    
    if (dataStartIndex !== -1) {
      for (let i = dataStartIndex; i < lines.length; i++) {
        const line = lines[i]?.trim()
        if (line && line.includes(':')) {
          const [date, value] = line.split(':').map(s => s.trim())
          if (date && value && !isNaN(parseFloat(value))) {
            data.push({
              x: new Date(date).getTime(),
              y: parseFloat(value)
            })
          }
        }
      }
    }
    
    if (data.length > 0) {
      indicators[indicatorName] = data
    }
  })
  
  return indicators
}

// RSI 子圖系列
const getRsiSeries = () => {
  if (analysis.marketReport?.rawData?.indicators) {
    const indicators = parseIndicatorsForChart(analysis.marketReport.rawData.indicators)
    
    if (indicators.rsi) {
      return [{
        data: indicators.rsi,
        name: 'RSI',
        type: 'line',
        color: '#6366f1'  // 藍紫色
      }]
    }
  }
  return []
}

// ATR 子圖系列
const getAtrSeries = () => {
  if (analysis.marketReport?.rawData?.indicators) {
    const indicators = parseIndicatorsForChart(analysis.marketReport.rawData.indicators)
    
    if (indicators.atr) {
      return [{
        data: indicators.atr,
        name: 'ATR',
        type: 'line',
        color: '#f59e0b'  // 橙色
      }]
    }
  }
  return []
}

// RSI 子圖選項
const getRsiChartOptions = () => ({
  chart: {
    type: 'line',
    height: 200,
    id: 'rsi-chart',
    toolbar: {
      show: false
    }
  },
  colors: ['#6366f1'],
  stroke: {
    width: 2,
    curve: 'straight'
  },
  legend: {
    show: false
  },
  title: {
    text: 'RSI (相對強弱指標)',
    align: 'left',
    style: {
      fontSize: '14px',
      fontWeight: 'bold',
      color: '#6366f1'
    }
  },
  xaxis: {
    type: 'datetime',
    labels: {
      show: false  // 隱藏 x 軸標籤，因為主圖已經顯示
    }
  },
  yaxis: {
    min: 0,
    max: 100,
    tickAmount: 4,
    labels: {
      formatter: (value: number) => {
        if (typeof value === 'number' && !isNaN(value)) {
          return value.toFixed(0);
        }
        return '0';
      }
    },
    title: {
      text: 'RSI',
      style: {
        color: '#6366f1'
      }
    }
  },
  annotations: {
    yaxis: [
      {
        y: 70,
        borderColor: '#ef4444',
        label: {
          borderColor: '#ef4444',
          style: {
            color: '#fff',
            background: '#ef4444'
          },
          text: '超買 (70)'
        }
      },
      {
        y: 30,
        borderColor: '#10b981',
        label: {
          borderColor: '#10b981',
          style: {
            color: '#fff',
            background: '#10b981'
          },
          text: '超賣 (30)'
        }
      }
    ]
  },
  tooltip: {
    enabled: true,
    theme: 'light',
    x: {
      format: 'yyyy-MM-dd'
    },
    y: {
      formatter: (value: number) => `RSI: ${value.toFixed(2)}`
    }
  }
})

// ATR 子圖選項
const getAtrChartOptions = () => ({
  chart: {
    type: 'line',
    height: 200,
    id: 'atr-chart',
    toolbar: {
      show: false
    }
  },
  colors: ['#f59e0b'],
  stroke: {
    width: 2,
    curve: 'straight'
  },
  legend: {
    show: false
  },
  title: {
    text: 'ATR (平均真實波幅)',
    align: 'left',
    style: {
      fontSize: '14px',
      fontWeight: 'bold',
      color: '#f59e0b'
    }
  },
  xaxis: {
    type: 'datetime',
    labels: {
      show: false  // 隱藏 x 軸標籤，因為主圖已經顯示
    }
  },
  yaxis: {
    labels: {
      formatter: (value: number) => {
        if (typeof value === 'number' && !isNaN(value)) {
          return value.toFixed(2);
        }
        return '0.00';
      }
    },
    title: {
      text: 'ATR',
      style: {
        color: '#f59e0b'
      }
    }
  },
  tooltip: {
    enabled: true,
    theme: 'light',
    x: {
      format: 'yyyy-MM-dd'
    },
    y: {
      formatter: (value: number) => `ATR: $${value.toFixed(2)}`
    }
  }
})

const exportToPDF = async () => {
  if (!analysis.marketReport && !analysis.newsReport && !analysis.fundamentalsReport && 
      !analysis.bullReports.length && !analysis.bearReports.length && !analysis.investmentPlan && 
      !analysis.traderDecision && !analysis.riskyReports.length && !analysis.safeReports.length && 
      !analysis.neutralReports.length && !analysis.riskAssessment) {
    alert('沒有可導出的報告')
    return
  }

  if (!date.value) {
    alert('請選擇日期')
    return
  }

  pdfExportLoading.value = true

  // 輔助函數：將內容分成段落並添加分頁保護
  const createPaginatedContent = (content: string, className: string = '') => {
    // 先應用 normalizeMarkdown 處理
    const normalizedContent = normalizeMarkdown(content)
    const html = marked.parse(normalizedContent) as string

    // 使用 DOMParser 來正確解析 HTML
    const parser = new DOMParser()
    const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html')
    const container = doc.body.firstChild as HTMLElement

    let result = ''

    // 遞歸函數來處理 DOM 節點
    const processNode = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent || ''
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element
        const tagName = element.tagName.toLowerCase()

        // 區塊級元素：需要分頁保護
        const blockElements = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote', 'pre']

        if (blockElements.includes(tagName)) {
          // 處理整個區塊元素及其子內容
          let innerHTML = ''
          element.childNodes.forEach(child => {
            innerHTML += processNode(child)
          })

          // 包裝在分頁保護的 div 中
          const wrappedHTML = `<${tagName}${Array.from(element.attributes).map(attr => ` ${attr.name}="${attr.value}"`).join('')}>${innerHTML}</${tagName}>`
          result += `<div style="page-break-inside: avoid; margin-bottom: 0.5rem; ${className}">${wrappedHTML}</div>`
          return ''
        } else {
          // 非區塊元素：正常處理
          let htmlString = `<${tagName}`
          Array.from(element.attributes).forEach(attr => {
            htmlString += ` ${attr.name}="${attr.value}"`
          })
          htmlString += '>'

          element.childNodes.forEach(child => {
            htmlString += processNode(child)
          })

          htmlString += `</${tagName}>`
          return htmlString
        }
      }
      return ''
    }

    // 處理所有子節點
    container.childNodes.forEach(processNode)

    console.log("html", html)
    console.log("result", result)

    return result
  }

  // 獲取圖表圖像（如果存在）
  let chartImage = ''
  if (chartRef.value && analysis.marketReport?.rawData?.stockData) {
    try {
      console.log('📊 [PDF] Exporting chart image...')
      // 使用 html2canvas 截取圖表 DOM 元素
      const chartElement = chartRef.value.$el.querySelector('.apexcharts-canvas')
      if (chartElement) {
        const canvas = await html2canvas(chartElement, {
          scale: 2, // 提高分辨率
          useCORS: true,
          allowTaint: false,
        })
        chartImage = canvas.toDataURL('image/png')
        console.log('📊 [PDF] Chart image exported successfully')
      } else {
        console.warn('📊 [PDF] Chart element not found')
      }
    } catch (error) {
      console.error('❌ [PDF] Failed to export chart image:', error)
    }
  }

  let toc = '<div style="margin: 20px 0; page-break-inside: avoid;"><h2 style="color: #2563eb; margin-bottom: 10px;">目錄</h2><ul style="list-style: none; padding: 0;">'
  if (analysis.newsReport) toc += '<li style="margin: 5px 0;"><a href="#news-analysis" style="color: #2563eb; text-decoration: none;">新聞分析</a></li>'
  if (analysis.fundamentalsReport) toc += '<li style="margin: 5px 0;"><a href="#fundamentals-analysis" style="color: #2563eb; text-decoration: none;">基本面分析</a></li>'
  if (analysis.bullReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#bull-debate" style="color: #2563eb; text-decoration: none;">Bull 分析師辯論</a></li>'
  if (analysis.bearReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#bear-debate" style="color: #2563eb; text-decoration: none;">Bear 分析師辯論</a></li>'
  if (analysis.investmentPlan) toc += '<li style="margin: 5px 0;"><a href="#investment-plan" style="color: #2563eb; text-decoration: none;">投資計劃</a></li>'
  if (analysis.traderDecision) toc += '<li style="margin: 5px 0;"><a href="#trader-decision" style="color: #2563eb; text-decoration: none;">Trader 決策</a></li>'
  if (analysis.riskyReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#risky-debate" style="color: #2563eb; text-decoration: none;">Risky 分析師辯論</a></li>'
  if (analysis.safeReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#safe-debate" style="color: #2563eb; text-decoration: none;">Safe 分析師辯論</a></li>'
  if (analysis.neutralReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#neutral-debate" style="color: #2563eb; text-decoration: none;">Neutral 分析師辯論</a></li>'
  if (analysis.riskAssessment) toc += '<li style="margin: 5px 0;"><a href="#risk-assessment" style="color: #2563eb; text-decoration: none;">風險評估</a></li>'
  toc += '</ul></div>'

  const dateForPDF = new Date(date.value!)
  dateForPDF.setHours(0, 0, 0, 0)
  const dateString = dateForPDF.toISOString().split('T')[0]

  const element = document.createElement('div')
  element.innerHTML = `
    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; font-size: 14px;">
      <h1 style="text-align: center; color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px; page-break-after: avoid;">
        ${ticker.value} 股票分析報告 - ${dayjs(dateForPDF).format('YYYY/MM/DD')}
      </h1>
      
      <!--${toc}-->
      
      ${analysis.totalDuration && analysis.totalTokenUsage ? `
      <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 15px; margin: 20px 0; page-break-inside: avoid;">
        <h2 style="color: #0ea5e9; margin-top: 0;">分析總結</h2>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px;">
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #059669;">${formatDuration(analysis.totalDuration)}</div>
            <div style="font-size: 12px; color: #6b7280;">總處理時間</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #2563eb;">${formatNumber(analysis.totalTokenUsage.inputTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">輸入 Token</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #ea580c;">${formatNumber(analysis.totalTokenUsage.outputTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">輸出 Token</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #7c3aed;">${formatNumber(analysis.totalTokenUsage.totalTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">總 Token</div>
          </div>
        </div>
      </div>
      ` : ''}

      ${chartImage ? `
      <div style="margin: 30px 0; page-break-inside: avoid;">
        <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">股票價格圖表</h2>
        <img src="${chartImage}" style="width: 100%; max-width: 600px; height: auto; border: 1px solid #e5e7eb; border-radius: 8px;" alt="股票價格圖表" />
      </div>
      ` : ''}

      ${analysis.marketReport ? `
      <!--<a name="market-analysis">aaa</a>
      <h7 style="opacity: 0; font-size: 1px; line-height: 1px; margin: 0; padding: 0;">市場分析</h7>-->
      <div id="market-analysis" style="margin: 30px 0;">
        <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">市場分析</h2>
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.marketReport.metadata.duration)} | 
          Token: ${formatNumber(analysis.marketReport.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.marketReport.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.marketReport.content)}</div>
      </div>
      ` : ''}

      ${analysis.newsReport ? `
      <div id="news-analysis" style="margin: 30px 0;">
        <h2 style="color: #059669; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">新聞分析</h2>
        <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.newsReport.metadata.duration)} | 
          Token: ${formatNumber(analysis.newsReport.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.newsReport.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.newsReport.content)}</div>
      </div>
      ` : ''}

      ${analysis.fundamentalsReport ? `
      <div id="fundamentals-analysis" style="margin: 30px 0;">
        <h2 style="color: #7c3aed; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">基本面分析</h2>
        <div style="background: #faf5ff; border-left: 4px solid #8b5cf6; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.fundamentalsReport.metadata.duration)} | 
          Token: ${formatNumber(analysis.fundamentalsReport.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.fundamentalsReport.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.fundamentalsReport.content)}</div>
      </div>
      ` : ''}

      ${analysis.bullReports.length > 0 ? `
      <div id="bull-debate" style="margin: 30px 0;">
        <h2 style="color: #059669; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Bull 分析師辯論</h2>
        ${analysis.bullReports.map((report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #059669; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Bull 分析</h3>
          <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `).join('')}
      </div>
      ` : ''}

      ${analysis.bearReports.length > 0 ? `
      <div id="bear-debate" style="margin: 30px 0;">
        <h2 style="color: #dc2626; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Bear 分析師辯論</h2>
        ${analysis.bearReports.map((report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #dc2626; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Bear 分析</h3>
          <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `).join('')}
      </div>
      ` : ''}

      ${analysis.investmentPlan ? `
      <div id="investment-plan" style="margin: 30px 0;">
        <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">投資計劃</h2>
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.investmentPlan.metadata.duration)} | 
          Token: ${formatNumber(analysis.investmentPlan.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.investmentPlan.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.investmentPlan.content)}</div>
      </div>
      ` : ''}

      ${analysis.traderDecision ? `
      <div id="trader-decision" style="margin: 30px 0;">
        <h2 style="color: #ea580c; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Trader 決策</h2>
        <div style="background: #fff7ed; border-left: 4px solid #f97316; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.traderDecision.metadata.duration)} | 
          Token: ${formatNumber(analysis.traderDecision.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.traderDecision.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.traderDecision.content)}</div>
      </div>
      ` : ''}

      ${analysis.riskyReports.length > 0 ? `
      <div id="risky-debate" style="margin: 30px 0;">
        <h2 style="color: #d97706; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Risky 分析師辯論</h2>
        ${analysis.riskyReports.map((report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #d97706; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Risky 分析</h3>
          <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `).join('')}
      </div>
      ` : ''}

      ${analysis.safeReports.length > 0 ? `
      <div id="safe-debate" style="margin: 30px 0;">
        <h2 style="color: #059669; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Safe 分析師辯論</h2>
        ${analysis.safeReports.map((report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #059669; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Safe 分析</h3>
          <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `).join('')}
      </div>
      ` : ''}

      ${analysis.neutralReports.length > 0 ? `
      <div id="neutral-debate" style="margin: 30px 0;">
        <h2 style="color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Neutral 分析師辯論</h2>
        ${analysis.neutralReports.map((report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #6b7280; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Neutral 分析</h3>
          <div style="background: #f9fafb; border-left: 4px solid #9ca3af; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `).join('')}
      </div>
      ` : ''}

      ${analysis.riskAssessment ? `
      <div id="risk-assessment" style="margin: 30px 0;">
        <h2 style="color: #dc2626; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">風險評估</h2>
        <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.riskAssessment.metadata.duration)} | 
          Token: ${formatNumber(analysis.riskAssessment.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.riskAssessment.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.riskAssessment.content)}</div>
      </div>
      ` : ''}

      <div style="margin-top: 50px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px;">
        報告生成時間: ${new Date().toLocaleString('zh-TW')} | Trading Agent v1.0
      </div>
    </div>
  `

  const opt = {
    enableLinks: true,
    margin: 1,
    filename: `${ticker.value}_${dateString}_analysis_report.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' as const }
  }

  try {
    await html2pdf().set(opt).from(element).save()
  } catch (error) {
    console.error('❌ [PDF] Failed to generate PDF:', error)
    alert('PDF 導出失敗，請稍後再試')
  } finally {
    pdfExportLoading.value = false
  }
}
</script>

<template>
  <div class="p-4 max-w-4xl mx-auto">
    <Card class="mb-4">
      <template #title>
        <h1 class="text-2xl font-bold text-primary">股票分析工具</h1>
      </template>

      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div class="flex flex-col">
            <label for="ticker" class="mb-2 font-medium">股票代碼</label>
            <InputText
              id="ticker"
              v-model="ticker"
              placeholder="例如: NVDA, 00001, BTC"
              class="w-full"
            />
          </div>

          <div class="flex flex-col">
            <label for="date" class="mb-2 font-medium">日期</label>
            <DatePicker
              id="date"
              v-model="date"
              dateFormat="yy-mm-dd"
              placeholder="選擇日期"
              class="w-full"
              :showIcon="true"
            />
          </div>

          <div class="flex flex-col">
            <label for="market" class="mb-2 font-medium">市場類型</label>
            <select
              id="market"
              v-model="selectedMarket"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">請選擇市場</option>
              <option value="US">美股 (NYSE/NASDAQ)</option>
              <option value="HK">港股 (HKEX)</option>
              <option value="CN">A股 (SSE/SZSE)</option>
              <option value="COMMODITY">大宗商品 (COMEX/ICE)</option>
              <option value="CRYPTO">加密貨幣 (Crypto Exchanges)</option>
            </select>
          </div>
        </div>

        <div class="flex justify-center">
          <Button
            @click="analyze"
            :disabled="loading"
            :loading="loading"
            class="px-6 py-2"
          >
            <template #default v-if="!loading">
              <i class="pi pi-search mr-2"></i>
              分析
            </template>
            <template #default v-else>
              <ProgressSpinner
                style="width: 20px; height: 20px"
                strokeWidth="4"
                class="mr-2"
              />
              分析中...
            </template>
          </Button>
        </div>
      </template>
    </Card>

    <!-- <div style="border: 1px solid red; padding: 10px; margin: 10px;">
      <h4>測試粗體渲染：</h4>
      <VueMarkdown :source="'**測試粗體** 正常文字'" />
      <VueMarkdown :source="'*   **列表中的粗體：** 測試文字'" />
      <VueMarkdown :source="'基於對英偉達 (NVDA) 的全面分析，我建議買入該股票。 儘管存在估值過高和短期內波動的風險，但該公司強勁的基本面、在人工智慧領域的主導地位以及積極的市場情緒表明了巨大的上升潛力。\n\n我同意風險分析師的觀點，即英偉達的盈利能力和增長前景非常引人注目。 雖然估值很高，但遠期市盈率表明，分析師預計未來盈利將會增長。 我認為保守分析師和中性分析師過於謹慎。\n\n我建議買入，初始倉位為投資組合的 20%，止損設置在 175 美元，目標價為 230 美元，時間框架為 6-12 個月。\n\nFINAL RISK JUDGEMENT: **買入**\nRISK LEVEL: **中**\n'" />
      <VueMarkdown :source="normalizeMarkdown('基於對英偉達 (NVDA) 的全面分析，我建議買入該股票。 儘管存在估值過高和短期內波動的風險，但該公司強勁的基本面、在人工智慧領域的主導地位以及積極的市場情緒表明了巨大的上升潛力。\n\n我同意風險分析師的觀點，即英偉達的盈利能力和增長前景非常引人注目。 雖然估值很高，但遠期市盈率表明，分析師預計未來盈利將會增長。 我認為保守分析師和中性分析師過於謹慎。\n\n我建議買入，初始倉位為投資組合的 20%，止損設置在 175 美元，目標價為 230 美元，時間框架為 6-12 個月。\n\nFINAL RISK JUDGEMENT: **買入**\nRISK LEVEL: **中**\n')" />
    </div> -->

    <Card v-if="loading" class="mb-4">
      <template #title>分析進度</template>
      <template #content>
        <div class="flex flex-col gap-4">
          <ProgressBar :value="getProgressValue()" class="w-full" />
          <div class="text-sm text-gray-600">總進度: {{ getProgressValue() }}%</div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex items-center gap-2">
              <i :class="getStatusIcon(progress.market)"></i>
              <span>市場分析: {{ getStatusText(progress.market) }}</span>
            </div>
            <div class="flex items-center gap-2">
              <i :class="getStatusIcon(progress.news)"></i>
              <span>新聞分析: {{ getStatusText(progress.news) }}</span>
            </div>
            <div class="flex items-center gap-2">
              <i :class="getStatusIcon(progress.fundamentals)"></i>
              <span>基本面分析: {{ getStatusText(progress.fundamentals) }}</span>
            </div>
            <div class="flex items-center gap-2">
              <i :class="getStatusIcon(progress.bull)"></i>
              <span>Bull 分析: {{ getStatusText(progress.bull) }}</span>
            </div>
            <div class="flex items-center gap-2">
              <i :class="getStatusIcon(progress.bear)"></i>
              <span>Bear 分析: {{ getStatusText(progress.bear) }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <i :class="getStatusIcon(progress.researchManager)"></i>
              <span>Research Manager: {{ getStatusText(progress.researchManager) }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <i :class="getStatusIcon(progress.trader)"></i>
              <span>Trader: {{ getStatusText(progress.trader) }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <i :class="getStatusIcon(progress.riskyAnalyst)"></i>
              <span>Risky Analyst: {{ getStatusText(progress.riskyAnalyst) }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <i :class="getStatusIcon(progress.safeAnalyst)"></i>
              <span>Safe Analyst: {{ getStatusText(progress.safeAnalyst) }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <i :class="getStatusIcon(progress.neutralAnalyst)"></i>
              <span>Neutral Analyst: {{ getStatusText(progress.neutralAnalyst) }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <i :class="getStatusIcon(progress.riskJudge)"></i>
              <span>Risk Judge: {{ getStatusText(progress.riskJudge) }}</span>
            </div>
          </div>
        </div>
      </template>
    </Card>

    <div v-if="analysis.marketReport || analysis.newsReport || analysis.fundamentalsReport || analysis.bullReports.length > 0 || analysis.bearReports.length > 0 || analysis.investmentPlan || analysis.traderDecision || analysis.riskyReports.length > 0 || analysis.safeReports.length > 0 || analysis.neutralReports.length > 0 || analysis.riskAssessment || analysis.error">
      <Card v-if="analysis.totalDuration && analysis.totalTokenUsage" class="mb-4 border-green-200 bg-green-50">
        <template #title>
          <i class="pi pi-check-circle text-green-600 mr-2"></i>
          分析完成總結
        </template>
        <template #content>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div class="p-3 bg-white rounded-lg border border-green-200">
              <div class="text-2xl font-bold text-green-600">{{ formatDuration(analysis.totalDuration) }}</div>
              <div class="text-sm text-gray-600">總處理時間</div>
            </div>
            <div class="p-3 bg-white rounded-lg border border-green-200">
              <div class="text-2xl font-bold text-blue-600">{{ formatNumber(analysis.totalTokenUsage.inputTokens) }}</div>
              <div class="text-sm text-gray-600">輸入 Token</div>
            </div>
            <div class="p-3 bg-white rounded-lg border border-green-200">
              <div class="text-2xl font-bold text-orange-600">{{ formatNumber(analysis.totalTokenUsage.outputTokens) }}</div>
              <div class="text-sm text-gray-600">輸出 Token</div>
            </div>
            <div class="p-3 bg-white rounded-lg border border-green-200">
              <div class="text-2xl font-bold text-purple-600">{{ formatNumber(analysis.totalTokenUsage.totalTokens) }}</div>
              <div class="text-sm text-gray-600">總 Token</div>
            </div>
          </div>
        </template>
      </Card>

      <div class="flex justify-center mb-4" v-if="analysis.totalDuration && analysis.totalTokenUsage">
        <Button
          @click="exportToPDF"
          :disabled="pdfExportLoading"
          :loading="pdfExportLoading"
          class="px-6 py-2"
          severity="success"
        >
          <template #default v-if="!pdfExportLoading">
            <i class="pi pi-file-pdf mr-2"></i>
            導出 PDF
          </template>
          <template #default v-else>
            <ProgressSpinner
              style="width: 20px; height: 20px"
              strokeWidth="4"
              class="mr-2"
            />
            導出中...
          </template>
        </Button>
      </div>
      <!-- 股票價格圖表 -->
      <div v-if="analysis?.marketReport?.rawData?.stockData && chartSeries.length > 0" class="mb-6 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
        <apexchart
          ref="chartRef"
          type="candlestick"
          :options="chartOptions"
          :series="chartSeries"
          height="400"
          @mounted="() => console.log('📊 [Chart] ApexChart component mounted')"
          @updated="() => console.log('📊 [Chart] ApexChart component updated')"
        />
      </div>

      <!-- RSI 子圖 -->
      <div v-if="getRsiSeries().length > 0" class="mb-4 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
        <apexchart
          type="line"
          :options="getRsiChartOptions()"
          :series="getRsiSeries()"
          height="200"
        />
      </div>

      <!-- ATR 子圖 -->
      <div v-if="getAtrSeries().length > 0" class="mb-6 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
        <apexchart
          type="line"
          :options="getAtrChartOptions()"
          :series="getAtrSeries()"
          height="200"
        />
      </div>
      <Fieldset legend="市場分析" :toggleable="true" class="mb-4" v-if="analysis.marketReport">
        <div class="mb-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div><strong>處理時間:</strong> {{ formatDuration(analysis.marketReport.metadata.duration) }}</div>
            <div><strong>輸入 Token:</strong> {{ formatNumber(analysis.marketReport.metadata.tokenUsage.inputTokens) }}</div>
            <div><strong>輸出 Token:</strong> {{ formatNumber(analysis.marketReport.metadata.tokenUsage.outputTokens) }}</div>
            <div><strong>總 Token:</strong> {{ formatNumber(analysis.marketReport.metadata.tokenUsage.totalTokens) }}</div>
            <div><strong>結束原因:</strong> {{ analysis.marketReport.metadata.finishReason }}</div>
            <div><strong>平均對數概率:</strong> {{ analysis.marketReport.metadata.avgLogprobs }}</div>
          </div>
        </div>


        <VueMarkdown :source="normalizeMarkdown(analysis.marketReport.content)" class="prose prose-sm max-w-none" />
      </Fieldset>

      <Fieldset legend="新聞分析" :toggleable="true" class="mb-4" v-if="analysis.newsReport">
        <div class="mb-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div><strong>處理時間:</strong> {{ formatDuration(analysis.newsReport.metadata.duration) }}</div>
            <div><strong>輸入 Token:</strong> {{ formatNumber(analysis.newsReport.metadata.tokenUsage.inputTokens) }}</div>
            <div><strong>輸出 Token:</strong> {{ formatNumber(analysis.newsReport.metadata.tokenUsage.outputTokens) }}</div>
            <div><strong>總 Token:</strong> {{ formatNumber(analysis.newsReport.metadata.tokenUsage.totalTokens) }}</div>
            <div><strong>結束原因:</strong> {{ analysis.newsReport.metadata.finishReason }}</div>
            <div><strong>平均對數概率:</strong> {{ analysis.newsReport.metadata.avgLogprobs }}</div>
          </div>
        </div>
        <VueMarkdown :source="normalizeMarkdown(analysis.newsReport.content)" class="prose prose-sm max-w-none" />
        
        <!-- Reference 資料 -->
        <div v-if="analysis.newsReport.rawData" class="mt-4">
          <!-- 公司新聞 -->
          <Fieldset legend="公司新聞" :toggleable="true" class="mb-3" v-if="analysis.newsReport.rawData.companyNews">
            <div class="bg-green-50 p-4 rounded-lg border border-green-200">
              <div class="mb-2">
                <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <i class="pi pi-building mr-1"></i>
                  公司相關新聞數據
                </span>
              </div>
              <div class="bg-white rounded border overflow-hidden">
                <NewsDataTable :news-json="analysis.newsReport.rawData.companyNews" />
              </div>
            </div>
          </Fieldset>
          
          <!-- 全球新聞 -->
          <Fieldset legend="全球新聞" :toggleable="true" class="mb-3" v-if="analysis.newsReport.rawData.globalNews">
            <div class="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div class="mb-2">
                <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  <i class="pi pi-globe mr-1"></i>
                  全球市場新聞數據
                </span>
              </div>
              <div class="bg-white rounded border overflow-hidden">
                <NewsDataTable :news-json="analysis.newsReport.rawData.globalNews" />
              </div>
            </div>
          </Fieldset>
        </div>
      </Fieldset>

      <Fieldset legend="基本面分析" :toggleable="true" class="mb-4 contents" v-if="analysis.fundamentalsReport">
        <div class="mb-3 p-3 bg-purple-50 rounded-lg border-l-4 border-purple-400">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div><strong>處理時間:</strong> {{ formatDuration(analysis.fundamentalsReport.metadata.duration) }}</div>
            <div><strong>輸入 Token:</strong> {{ formatNumber(analysis.fundamentalsReport.metadata.tokenUsage.inputTokens) }}</div>
            <div><strong>輸出 Token:</strong> {{ formatNumber(analysis.fundamentalsReport.metadata.tokenUsage.outputTokens) }}</div>
            <div><strong>總 Token:</strong> {{ formatNumber(analysis.fundamentalsReport.metadata.tokenUsage.totalTokens) }}</div>
            <div><strong>結束原因:</strong> {{ analysis.fundamentalsReport.metadata.finishReason }}</div>
            <div><strong>平均對數概率:</strong> {{ analysis.fundamentalsReport.metadata.avgLogprobs }}</div>
          </div>
        </div>
        <VueMarkdown :source="normalizeMarkdown(analysis.fundamentalsReport.content)" class="prose prose-sm max-w-none" />
        
        <!-- Reference 資料 -->
        <div v-if="analysis.fundamentalsReport.rawData" class="mt-4">
          <!-- 基本財務指標 -->
          <Fieldset legend="基本財務指標" :toggleable="true" class="mb-3 contents" v-if="analysis.fundamentalsReport.rawData.fundamentals">
            <div class="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <div class="mb-2">
                <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                  <i class="pi pi-chart-line mr-1"></i>
                  基本財務指標數據
                </span>
              </div>
              <div class="bg-white rounded border overflow-auto">
                <DynamicJsonTable :json-data="JSON.parse(analysis.fundamentalsReport.rawData.fundamentals)" />
              </div>
            </div>
          </Fieldset>
          
          <!-- 資產負債表 -->
          <Fieldset legend="資產負債表" :toggleable="true" class="mb-3 contents" v-if="analysis.fundamentalsReport.rawData.balanceSheet">
            <div class="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div class="mb-2">
                <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  <i class="pi pi-file mr-1"></i>
                  資產負債表數據
                </span>
              </div>
              <div class="bg-white rounded border overflow-auto">
                <DynamicJsonTable :json-data="JSON.parse(analysis.fundamentalsReport.rawData.balanceSheet)" />
              </div>
            </div>
          </Fieldset>
          
          <!-- 現金流量表 -->
          <Fieldset legend="現金流量表" :toggleable="true" class="mb-3 contents" v-if="analysis.fundamentalsReport.rawData.cashflow" style="overflow: visible; width: 100%;">
            <div class="bg-green-50 p-4 rounded-lg border border-green-200">
              <div class="mb-2">
                <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <i class="pi pi-dollar mr-1"></i>
                  現金流量表數據
                </span>
              </div>
              <div class="bg-white rounded border overflow-auto" style="width: 100%; max-width: none;">
                <DynamicJsonTable :json-data="JSON.parse(analysis.fundamentalsReport.rawData.cashflow)" />
              </div>
            </div>
          </Fieldset>
          
          <!-- 損益表 -->
          <Fieldset legend="損益表" :toggleable="true" class="mb-3 contents" v-if="analysis.fundamentalsReport.rawData.incomeStatement">
            <div class="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <div class="mb-2">
                <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                  <i class="pi pi-chart-bar mr-1"></i>
                  損益表數據
                </span>
              </div>
              <div class="bg-white rounded border overflow-auto">
                <DynamicJsonTable :json-data="JSON.parse(analysis.fundamentalsReport.rawData.incomeStatement)" />
              </div>
            </div>
          </Fieldset>
        </div>
      </Fieldset>

      <Fieldset legend="Bull 分析師辯論" :toggleable="true" class="mb-4" v-if="analysis.bullReports.length > 0">
        <div v-for="(report, index) in analysis.bullReports" :key="`bull-${index}`" class="mb-4">
          <div class="mb-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-semibold text-green-800">第 {{ index + 1 }} 輪 Bull 分析</h4>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><strong>處理時間:</strong> {{ formatDuration(report.metadata.duration) }}</div>
              <div><strong>輸入 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.inputTokens) }}</div>
              <div><strong>輸出 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.outputTokens) }}</div>
              <div><strong>總 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.totalTokens) }}</div>
              <div><strong>結束原因:</strong> {{ report.metadata.finishReason }}</div>
              <div><strong>平均對數概率:</strong> {{ report.metadata.avgLogprobs }}</div>
            </div>
          </div>
          <VueMarkdown :source="normalizeMarkdown(report.content)" class="prose prose-sm max-w-none" />
        </div>
      </Fieldset>

      <Fieldset legend="Bear 分析師辯論" :toggleable="true" class="mb-4" v-if="analysis.bearReports.length > 0">
        <div v-for="(report, index) in analysis.bearReports" :key="`bear-${index}`" class="mb-4">
          <div class="mb-3 p-3 bg-red-50 rounded-lg border-l-4 border-red-400">
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-semibold text-red-800">第 {{ index + 1 }} 輪 Bear 分析</h4>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><strong>處理時間:</strong> {{ formatDuration(report.metadata.duration) }}</div>
              <div><strong>輸入 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.inputTokens) }}</div>
              <div><strong>輸出 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.outputTokens) }}</div>
              <div><strong>總 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.totalTokens) }}</div>
              <div><strong>結束原因:</strong> {{ report.metadata.finishReason }}</div>
              <div><strong>平均對數概率:</strong> {{ report.metadata.avgLogprobs }}</div>
            </div>
          </div>
          <VueMarkdown :source="normalizeMarkdown(report.content)" class="prose prose-sm max-w-none" />
        </div>
      </Fieldset>

      <Fieldset legend="投資計劃" :toggleable="true" class="mb-4" v-if="analysis.investmentPlan">
        <div class="mb-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div><strong>處理時間:</strong> {{ formatDuration(analysis.investmentPlan.metadata.duration) }}</div>
            <div><strong>輸入 Token:</strong> {{ formatNumber(analysis.investmentPlan.metadata.tokenUsage.inputTokens) }}</div>
            <div><strong>輸出 Token:</strong> {{ formatNumber(analysis.investmentPlan.metadata.tokenUsage.outputTokens) }}</div>
            <div><strong>總 Token:</strong> {{ formatNumber(analysis.investmentPlan.metadata.tokenUsage.totalTokens) }}</div>
            <div><strong>結束原因:</strong> {{ analysis.investmentPlan.metadata.finishReason }}</div>
            <div><strong>平均對數概率:</strong> {{ analysis.investmentPlan.metadata.avgLogprobs }}</div>
          </div>
        </div>
        <VueMarkdown :source="normalizeMarkdown(analysis.investmentPlan.content)" class="prose prose-sm max-w-none" />
      </Fieldset>

      <Fieldset legend="Trader 決策" :toggleable="true" class="mb-4" v-if="analysis.traderDecision">
        <div class="mb-3 p-3 bg-orange-50 rounded-lg border-l-4 border-orange-400">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div><strong>處理時間:</strong> {{ formatDuration(analysis.traderDecision.metadata.duration) }}</div>
            <div><strong>輸入 Token:</strong> {{ formatNumber(analysis.traderDecision.metadata.tokenUsage.inputTokens) }}</div>
            <div><strong>輸出 Token:</strong> {{ formatNumber(analysis.traderDecision.metadata.tokenUsage.outputTokens) }}</div>
            <div><strong>總 Token:</strong> {{ formatNumber(analysis.traderDecision.metadata.tokenUsage.totalTokens) }}</div>
            <div><strong>結束原因:</strong> {{ analysis.traderDecision.metadata.finishReason }}</div>
            <div><strong>平均對數概率:</strong> {{ analysis.traderDecision.metadata.avgLogprobs }}</div>
          </div>
        </div>
        <VueMarkdown :source="normalizeMarkdown(analysis.traderDecision.content)" class="prose prose-sm max-w-none" />
      </Fieldset>

      <Fieldset legend="Risky 分析師辯論" :toggleable="true" class="mb-4" v-if="analysis.riskyReports.length > 0">
        <div v-for="(report, index) in analysis.riskyReports" :key="`risky-${index}`" class="mb-4">
          <div class="mb-3 p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-semibold text-yellow-800">第 {{ index + 1 }} 輪 Risky 分析</h4>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><strong>處理時間:</strong> {{ formatDuration(report.metadata.duration) }}</div>
              <div><strong>輸入 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.inputTokens) }}</div>
              <div><strong>輸出 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.outputTokens) }}</div>
              <div><strong>總 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.totalTokens) }}</div>
              <div><strong>結束原因:</strong> {{ report.metadata.finishReason }}</div>
              <div><strong>平均對數概率:</strong> {{ report.metadata.avgLogprobs }}</div>
            </div>
          </div>
          <VueMarkdown :source="normalizeMarkdown(report.content)" class="prose prose-sm max-w-none" />
        </div>
      </Fieldset>

      <Fieldset legend="Safe 分析師辯論" :toggleable="true" class="mb-4" v-if="analysis.safeReports.length > 0">
        <div v-for="(report, index) in analysis.safeReports" :key="`safe-${index}`" class="mb-4">
          <div class="mb-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-semibold text-green-800">第 {{ index + 1 }} 輪 Safe 分析</h4>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><strong>處理時間:</strong> {{ formatDuration(report.metadata.duration) }}</div>
              <div><strong>輸入 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.inputTokens) }}</div>
              <div><strong>輸出 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.outputTokens) }}</div>
              <div><strong>總 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.totalTokens) }}</div>
              <div><strong>結束原因:</strong> {{ report.metadata.finishReason }}</div>
              <div><strong>平均對數概率:</strong> {{ report.metadata.avgLogprobs }}</div>
            </div>
          </div>
          <VueMarkdown :source="normalizeMarkdown(report.content)" class="prose prose-sm max-w-none" />
        </div>
      </Fieldset>

      <Fieldset legend="Neutral 分析師辯論" :toggleable="true" class="mb-4" v-if="analysis.neutralReports.length > 0">
        <div v-for="(report, index) in analysis.neutralReports" :key="`neutral-${index}`" class="mb-4">
          <div class="mb-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
            <div class="flex items-center justify-between mb-2">
              <h4 class="font-semibold text-blue-800">第 {{ index + 1 }} 輪 Neutral 分析</h4>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><strong>處理時間:</strong> {{ formatDuration(report.metadata.duration) }}</div>
              <div><strong>輸入 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.inputTokens) }}</div>
              <div><strong>輸出 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.outputTokens) }}</div>
              <div><strong>總 Token:</strong> {{ formatNumber(report.metadata.tokenUsage.totalTokens) }}</div>
              <div><strong>結束原因:</strong> {{ report.metadata.finishReason }}</div>
              <div><strong>平均對數概率:</strong> {{ report.metadata.avgLogprobs }}</div>
            </div>
          </div>
          <VueMarkdown :source="normalizeMarkdown(report.content)" class="prose prose-sm max-w-none" />
        </div>
      </Fieldset>

      <Fieldset legend="風險評估" :toggleable="true" class="mb-4" v-if="analysis.riskAssessment">
        <div class="mb-3 p-3 bg-red-50 rounded-lg border-l-4 border-red-400">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div><strong>處理時間:</strong> {{ formatDuration(analysis.riskAssessment.metadata.duration) }}</div>
            <div><strong>輸入 Token:</strong> {{ formatNumber(analysis.riskAssessment.metadata.tokenUsage.inputTokens) }}</div>
            <div><strong>輸出 Token:</strong> {{ formatNumber(analysis.riskAssessment.metadata.tokenUsage.outputTokens) }}</div>
            <div><strong>總 Token:</strong> {{ formatNumber(analysis.riskAssessment.metadata.tokenUsage.totalTokens) }}</div>
            <div><strong>結束原因:</strong> {{ analysis.riskAssessment.metadata.finishReason }}</div>
            <div><strong>平均對數概率:</strong> {{ analysis.riskAssessment.metadata.avgLogprobs }}</div>
          </div>
        </div>
        <VueMarkdown :source="normalizeMarkdown(analysis.riskAssessment.content)" class="prose prose-sm max-w-none" />
      </Fieldset>

      <Card v-if="analysis.error" class="border-red-200 bg-red-50">
        <template #content>
          <div class="flex items-center text-red-700">
            <i class="pi pi-exclamation-triangle mr-2"></i>
            <span>{{ analysis.error }}</span>
          </div>
        </template>
      </Card>
    </div>
  </div>
</template>

<style scoped>
:deep(.p-button) {
  transition: all 0.2s;
}

:deep(.p-button:hover:not(.p-disabled)) {
  transform: scale(1.05);
}

/* Markdown 樣式 */
:deep(.prose) {
  color: var(--text-color);
  max-width: none;
}

:deep(.prose h1),
:deep(.prose h2),
:deep(.prose h3),
:deep(.prose h4),
:deep(.prose h5),
:deep(.prose h6) {
  color: var(--text-color);
  font-weight: 600;
  margin-top: 1rem;
  margin-bottom: 0.5rem;
}

:deep(.prose h1) {
  font-size: 1.5rem;
  border-bottom: 2px solid var(--primary-color);
  padding-bottom: 0.5rem;
}

:deep(.prose h2) {
  font-size: 1.25rem;
  border-bottom: 1px solid var(--surface-border);
  padding-bottom: 0.25rem;
}

:deep(.prose strong) {
  color: var(--primary-color);
  font-weight: 600;
}

:deep(.prose code) {
  background-color: var(--surface-section);
  color: var(--text-color-secondary);
  padding: 0.125rem 0.25rem;
  border-radius: 0.25rem;
  font-size: 0.875em;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

:deep(.prose pre) {
  background-color: var(--surface-section);
  border: 1px solid var(--surface-border);
  border-radius: 0.5rem;
  padding: 1rem;
  overflow-x: auto;
}

:deep(.prose pre code) {
  background-color: transparent;
  padding: 0;
  border-radius: 0;
}

:deep(.prose blockquote) {
  border-left: 4px solid var(--primary-color);
  padding-left: 1rem;
  color: var(--text-color-secondary);
  font-style: italic;
  margin: 1rem 0;
}

:deep(.prose ul),
:deep(.prose ol) {
  padding-left: 1.5rem;
  margin: 1rem 0;
}

:deep(.prose li) {
  margin: 0.25rem 0;
}

:deep(.prose p) {
  margin: 0.75rem 0;
  line-height: 1.6;
}

:deep(.prose table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0;
}

:deep(.prose th),
:deep(.prose td) {
  border: 1px solid var(--surface-border);
  padding: 0.5rem;
  text-align: left;
}

:deep(.prose th) {
  background-color: var(--surface-section);
  font-weight: 600;
}
</style>
