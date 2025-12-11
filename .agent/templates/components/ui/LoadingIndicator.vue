<!--
  全域 Loading 組件
  用於顯示載入狀態，提供美觀的視覺回饋
-->
<template>
  <Transition enter-active-class="transition-opacity duration-300" leave-active-class="transition-opacity duration-300"
    enter-from-class="opacity-0" enter-to-class="opacity-100" leave-from-class="opacity-100" leave-to-class="opacity-0">
    <div v-if="visible"
      class="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 px-4 py-3">
      <!-- 旋轉動畫 -->
      <div class="relative">
        <div
          class="w-5 h-5 border-2 border-gray-300 dark:border-gray-600 border-t-blue-500 dark:border-t-blue-400 rounded-full animate-spin">
        </div>
        <div
          class="absolute inset-0 w-5 h-5 border-2 border-transparent border-t-blue-400 dark:border-t-blue-300 rounded-full animate-spin animation-delay-150">
        </div>
      </div>

      <!-- 文字內容 -->
      <div class="flex flex-col">
        <span class="text-sm font-medium text-gray-900 dark:text-gray-100">
          {{ title || '載入中' }}
        </span>
        <span v-if="message" class="text-xs text-gray-500 dark:text-gray-400">
          {{ message }}
        </span>
      </div>

      <!-- 可選的進度條 -->
      <div v-if="showProgress && progress !== undefined" class="w-16">
        <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
          <div class="bg-blue-500 h-1.5 rounded-full transition-all duration-300 ease-out"
            :style="{ width: progress + '%' }"></div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
interface Props {
  visible?: boolean
  title?: string
  message?: string
  showProgress?: boolean
  progress?: number
}

withDefaults(defineProps<Props>(), {
  visible: false,
  title: '載入中',
  message: '',
  showProgress: false,
  progress: 0,
})
</script>

<style scoped>
.animation-delay-150 {
  animation-delay: 0.15s;
}
</style>