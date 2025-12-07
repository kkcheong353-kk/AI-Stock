<template>
  <div class="relative w-full">
    <div class="relative">
      <input type="text" v-model="searchQuery" @input="handleInput" @focus="showResults = true" @blur="handleBlur"
        class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
        :placeholder="placeholder" :disabled="loading" />
      <div v-if="loading" class="absolute right-3 top-1/2 transform -translate-y-1/2">
        <svg class="animate-spin h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none"
          viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
          </path>
        </svg>
      </div>
    </div>

    <div v-if="showResults && (results.length > 0 || error)"
      class="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
      <div v-if="error" class="px-4 py-2 text-red-500 dark:text-red-400 text-sm">
        {{ error }}
      </div>
      <ul v-else>
        <li v-for="result in results" :key="result.symbol" @mousedown="selectResult(result)"
          class="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex justify-between items-center">
          <div>
            <span class="font-medium text-gray-900 dark:text-gray-100">{{ result.symbol }}</span>
            <span class="ml-2 text-sm text-gray-500 dark:text-gray-400">{{ result.name }}</span>
          </div>
          <div class="text-xs text-gray-400 dark:text-gray-500">
            {{ result.market }}
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useDebounceFn } from '@vueuse/core';

interface StockSearchResult {
  symbol: string;
  name: string;
  market: string;
  type: string;
  currency?: string;
}

const props = defineProps<{
  modelValue?: string;
  placeholder?: string;
  market?: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'select', result: StockSearchResult): void;
}>();

const searchQuery = ref(props.modelValue || '');
const results = ref<StockSearchResult[]>([]);
const loading = ref(false);
const showResults = ref(false);
const error = ref<string | null>(null);

const searchStocks = async (query: string) => {
  if (!query || query.length < 2) {
    results.value = [];
    return;
  }

  loading.value = true;
  error.value = null;

  try {
    const params = new URLSearchParams({ q: query });
    if (props.market) {
      params.append('market', props.market);
    }

    const response = await fetch(`http://localhost:3000/api/stocks?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to fetch stock data');
    }

    const data = await response.json();
    results.value = data;
  } catch (e) {
    console.error('Search error:', e);
    error.value = 'Failed to search stocks';
    results.value = [];
  } finally {
    loading.value = false;
  }
};

const debouncedSearch = useDebounceFn(searchStocks, 300);

const handleInput = () => {
  emit('update:modelValue', searchQuery.value);
  debouncedSearch(searchQuery.value);
};

const selectResult = (result: StockSearchResult) => {
  searchQuery.value = result.symbol;
  emit('update:modelValue', result.symbol);
  emit('select', result);
  showResults.value = false;
};

const handleBlur = () => {
  // Delay hiding results to allow click event to fire
  setTimeout(() => {
    showResults.value = false;
  }, 200);
};

watch(() => props.modelValue, (newValue) => {
  if (newValue !== searchQuery.value) {
    searchQuery.value = newValue || '';
  }
});
</script>
