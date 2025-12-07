<template>
  <div class="dynamic-json-table">
    <div v-for="(value, key) in jsonData" :key="key" class="mb-4">
      <h4 class="font-semibold text-gray-700 dark:text-gray-200 mb-2">{{ key }}</h4>

      <!-- 如果是數組，顯示為表格 -->
      <div v-if="Array.isArray(value)" class="overflow-x-auto">
        <table v-if="value.length > 0"
          class="w-full text-sm border-collapse border border-gray-300 dark:border-gray-700">
          <thead class="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th v-for="header in getTableHeaders(value[0])" :key="header"
                class="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                {{ header }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in value.slice(0, 5)" :key="index"
              class="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td v-for="header in getTableHeaders(value[0])" :key="header"
                class="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:text-gray-300">
                <span v-if="typeof item[header] === 'object'"
                  class="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                  {{ truncateText(JSON.stringify(item[header]), 50) }}
                </span>
                <span v-else>{{ truncateText(String(item[header]), 100) }}</span>
              </td>
            </tr>
            <tr v-if="value.length > 5" class="bg-gray-50 dark:bg-gray-800">
              <td :colspan="getTableHeaders(value[0]).length"
                class="px-3 py-2 text-center text-gray-500 dark:text-gray-400 italic">
                ... 還有 {{ value.length - 5 }} 個項目
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="text-gray-500 dark:text-gray-400 italic">空數組</div>
      </div>

      <!-- 如果是對象，顯示為鍵值對 -->
      <div v-else-if="typeof value === 'object' && value !== null" class="bg-gray-50 dark:bg-gray-800/50 p-3 rounded">
        <div v-for="(subValue, subKey) in value" :key="subKey" class="mb-2">
          <span class="font-medium text-blue-600 dark:text-blue-400">{{ subKey }}:</span>
          <span v-if="typeof subValue === 'object'"
            class="text-xs bg-white dark:bg-gray-700 px-2 py-1 rounded ml-2 border dark:border-gray-600 dark:text-gray-300">
            {{ truncateText(JSON.stringify(subValue), 100) }}
          </span>
          <span v-else class="ml-2 dark:text-gray-300">{{ subValue }}</span>
        </div>
      </div>

      <!-- 如果是簡單值 -->
      <div v-else class="bg-gray-50 dark:bg-gray-800/50 p-3 rounded">
        <span class="font-medium dark:text-gray-300">{{ value }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  jsonData: Record<string, any>
}

const props = defineProps<Props>()

// 獲取表格標題
const getTableHeaders = (firstItem: any): string[] => {
  if (typeof firstItem === 'object' && firstItem !== null) {
    return Object.keys(firstItem)
  }
  return []
}

// 截斷文本
const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}
</script>

<style scoped>
/* .dynamic-json-table {
  max-height: 600px;
  overflow-y: auto;
} */
</style>