<template>
  <div class="news-cards-container">
    <!-- 分頁控制 -->
    <div class="flex justify-between items-center mb-4">
      <div class="text-sm text-gray-600 dark:text-gray-400">
        顯示 {{ (currentPage - 1) * itemsPerPage + 1 }} - {{ Math.min(currentPage * itemsPerPage, totalItems) }} 條,共 {{
          totalItems }} 條
      </div>
      <div class="flex items-center gap-2">
        <label class="text-sm text-gray-600 dark:text-gray-400">每頁顯示:</label>
        <select v-model="itemsPerPage" @change="currentPage = 1"
          class="px-2 py-1 border rounded text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option :value="3">3</option>
          <option :value="6">6</option>
          <option :value="9">9</option>
          <option :value="50">50</option>
        </select>
      </div>
    </div>

    <!-- 新聞卡片網格 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
      <div v-for="(news, index) in paginatedNews" :key="index"
        class="news-card bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 border border-gray-200 dark:border-gray-700 overflow-hidden h-96 flex flex-col">
        <!-- 縮圖區域 -->
        <div class="relative h-32 overflow-hidden bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
          <img v-if="news.banner_image" :src="news.banner_image" :alt="news.title"
            class="w-full h-full object-cover object-center block" />
          <div v-else
            class="text-gray-500 dark:text-gray-400 text-sm flex items-center justify-center gap-2 w-full h-full">
            <i class="pi pi-image"></i> 無圖片
          </div>
          <div class="absolute top-2 right-2">
            <span :class="getSentimentBadgeClass(news.overall_sentiment_label)"
              class="px-2 py-1 text-xs font-medium rounded-full">
              {{ news.overall_sentiment_label }}
            </span>
          </div>
        </div>

        <!-- 內容區域 -->
        <div class="p-4">
          <!-- 標題 -->
          <h3 class="font-semibold text-gray-900 dark:text-gray-100 mb-2 line-clamp-2"
            v-tooltip.top="{ value: news.title, showDelay: 500, hideDelay: 300 }">
            <a v-if="isUrl(news.url)" :href="news.url" target="_blank"
              class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              {{ news.title }}
            </a>
            <span v-else>{{ news.title }}</span>
          </h3>

          <!-- 摘要 -->
          <p class="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-3"
            v-tooltip.top="{ value: news.summary, showDelay: 500, hideDelay: 300 }">
            {{ news.summary }}
          </p>

          <!-- 元信息 -->
          <div class="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-3">
            <span v-if="news.source" class="flex items-center gap-1">
              <i class="pi pi-building"></i>
              {{ news.source }}
            </span>
            <span v-if="news.time_published" class="flex items-center gap-1">
              <i class="pi pi-calendar"></i>
              {{ formatDate(news.time_published) }}
            </span>
            <span v-if="news.authors && news.authors.length > 0" class="flex items-center gap-1 text-xs">
              <i class="pi pi-user text-gray-400"></i>
              <span class="text-sm">
                <template v-for="(author, index) in news.authors.slice(0, 2)" :key="index">
                  <span v-if="index > 0">, </span>
                  <span v-if="isUrl(author)">
                    <a :href="author" target="_blank" class="text-blue-500 hover:text-blue-400 underline">
                      <i class="pi pi-external-link text-xs"></i>
                    </a>
                  </span>
                  <span v-else>{{ author }}</span>
                </template>
                <span v-if="news.authors.length > 2" class="text-gray-400"> 等</span>
              </span>
            </span>
          </div>

          <!-- 主題標籤 -->
          <div v-if="news.topics && news.topics.length > 0" class="flex flex-wrap gap-1">
            <span v-for="topic in news.topics.slice(0, 3)" :key="topic.topic"
              class="inline-block px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full">
              #{{ topic.topic }}
            </span>
            <span v-if="news.topics.length > 3" class="text-xs text-gray-500 dark:text-gray-400 self-center">
              +{{ news.topics.length - 3 }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 分頁按鈕 -->
    <div class="flex justify-center items-center gap-2">
      <button @click="currentPage = Math.max(1, currentPage - 1)" :disabled="currentPage === 1"
        class="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 transition-colors">
        <i class="pi pi-chevron-left"></i> 上一頁
      </button>

      <span class="text-sm text-gray-600 dark:text-gray-400">
        第 {{ currentPage }} 頁,共 {{ totalPages }} 頁
      </span>

      <button @click="currentPage = Math.min(totalPages, currentPage + 1)" :disabled="currentPage === totalPages"
        class="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 transition-colors">
        下一頁 <i class="pi pi-chevron-right"></i>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'

interface Props {
  newsJson: string
}

const props = defineProps<Props>()

// 分頁狀態
const currentPage = ref(1)
const itemsPerPage = ref(3)

// 解析新聞數據
const parsedNews = computed(() => {
  try {
    const parsed = JSON.parse(props.newsJson)

    // Case 1: Alpha Vantage format ({ feed: [...] })
    if (parsed && parsed.feed && Array.isArray(parsed.feed)) {
      return parsed.feed
    }

    // Case 2: AAStocks format (Array of objects)
    if (Array.isArray(parsed)) {
      return parsed.map((item: any) => ({
        title: item.title,
        url: item.link, // Map link to url
        summary: item.summary,
        time_published: item.time, // Map time to time_published
        source: item.source || 'AAStocks',
        banner_image: null, // AAStocks doesn't provide images usually
        overall_sentiment_label: 'Neutral', // Default to Neutral as AAStocks doesn't provide sentiment
        authors: [],
        topics: []
      }))
    }

    return []
  } catch (error) {
    console.error('解析新聞數據失敗:', error)
    return []
  }
})

// 分頁計算
const totalItems = computed(() => parsedNews.value.length)
const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage.value))
const paginatedNews = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return parsedNews.value.slice(start, end)
})

// 格式化日期
const formatDate = (dateString: string) => {
  if (!dateString) return '-'
  try {
    let date

    // 處理格式如 "20251115T191800"
    if (dateString.includes('T') && dateString.length === 15) {
      // 手動解析緊湊格式
      const year = dateString.substring(0, 4)
      const month = dateString.substring(4, 6)
      const day = dateString.substring(6, 8)
      const hour = dateString.substring(9, 11)
      const minute = dateString.substring(11, 13)
      const second = dateString.substring(13, 15)

      date = dayjs(`${year}-${month}-${day} ${hour}:${minute}:${second}`)
    } else {
      // 嘗試直接解析其他格式
      date = dayjs(dateString)
    }

    // 檢查日期是否有效
    if (!date.isValid()) {
      return dateString
    }

    // 格式化為中文格式
    return date.format('MM/DD HH:mm')
  } catch (error) {
    return dateString
  }
}

// 獲取情緒標籤的樣式類
const getSentimentBadgeClass = (sentiment: string) => {
  switch (sentiment?.toLowerCase()) {
    case 'bullish':
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800'
    case 'somewhat-bullish':
      return 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
    case 'neutral':
      return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
    case 'somewhat-bearish':
      return 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800'
    case 'bearish':
      return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800'
    default:
      return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-600'
  }
}

// 檢查是否為 URL
const isUrl = (str: string): boolean => {
  try {
    new URL(str)
    return str.startsWith('http://') || str.startsWith('https://')
  } catch {
    return false
  }
}
</script>

<style scoped>
.news-cards-container {
  max-width: 100%;
}

.news-card {
  transition: all 0.2s ease;
}

.news-card:hover {
  transform: translateY(-2px);
}

/* 確保卡片內容區域正確佈局 */
.news-card>div:last-child {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* 標題區域 */
.news-card h3 {
  flex-shrink: 0;
}

/* 摘要區域 */
.news-card p {
  flex: 1;
  min-height: 0;
  /* 允許 flex 子項縮小 */
}

/* 元信息區域 */
.news-card>div:last-child>div:nth-child(3) {
  flex-shrink: 0;
}

/* 主題標籤區域 */
.news-card>div:last-child>div:last-child {
  flex-shrink: 0;
}

/* 行截斷工具類 */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 強制固定圖片容器高度 */
.news-card>div:first-child {
  height: 128px !important;
  min-height: 128px !important;
  max-height: 128px !important;
}
</style>