<template>
  <div class="p-4 max-w-7xl mx-auto">
    <!-- Analysis Form -->
    <AnalysisForm :loading="loading" @analyze="handleAnalyze" />

    <!-- Error Display -->
    <Card v-if="error" class="mt-4 bg-red-50 dark:bg-red-900/20">
      <template #content>
        <div class="text-red-600 dark:text-red-400">
          <i class="pi pi-exclamation-triangle mr-2"></i>
          {{ error }}
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Card from 'primevue/card'
import { useAnalysis } from '@/composables/useAnalysis'
import { useErrorHandler } from '@/composables/useErrorHandler'
import AnalysisForm from '@/components/analysis/AnalysisForm.vue'

// Router
const router = useRouter()

// Composables
const { startAnalysis } = useAnalysis()
const { handleError } = useErrorHandler()

// Local state
const loading = ref(false)
const error = ref<string | null>(null)

// Handle analysis request
async function handleAnalyze(ticker: string, date: Date, marketType: string) {
  loading.value = true
  error.value = null

  try {
    const result = await startAnalysis(ticker, date, marketType)

    // Navigate to analysis detail page
    router.push(`/analysis/${result.data.requestId}`)
  } catch (err) {
    const errorInfo = handleError(err, { defaultTitle: '分析失敗' })
    error.value = errorInfo.displayMessage
    loading.value = false
  }
}
</script>