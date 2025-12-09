<template>
  <div class="relative w-full" ref="containerRef">
    <div class="relative">
      <input type="text" v-model="searchQuery" @input="handleInput" @focus="handleFocus"
        @keydown.down.prevent="navigateResults('down')" @keydown.up.prevent="navigateResults('up')"
        @keydown.enter.prevent="selectHighlighted" @keydown.esc="showResults = false"
        class="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
        :placeholder="placeholder" />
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
        <li v-for="(result, index) in results" :key="result.symbol" @mousedown.prevent="selectResult(result)"
          class="px-4 py-2 cursor-pointer flex justify-between items-center transition-colors duration-150"
          :class="{ 'bg-blue-50 dark:bg-blue-900/30': index === highlightedIndex, 'hover:bg-gray-100 dark:hover:bg-gray-700': index !== highlightedIndex }">
          <div>
            <span class="font-medium text-gray-900 dark:text-gray-100">{{ result.symbol }}</span>
            <span class="ml-2 text-sm text-gray-500 dark:text-gray-400">{{ result.name }}</span>
          </div>
          <div class="text-xs text-gray-400 dark:text-gray-500 font-mono">
            {{ result.market }}
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { useStockSearch } from '@/composables/useStockSearch';
import type { StockSearchResult } from '@/composables/useStockSearch';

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
const showResults = ref(false);
const highlightedIndex = ref(-1);
const containerRef = ref<HTMLElement | null>(null);

const { results, loading, error, searchStocks } = useStockSearch();

// Close dropdown when clicking outside
onClickOutside(containerRef, () => {
  showResults.value = false;
});

// Watch for external model value changes
watch(() => props.modelValue, (newVal) => {
  if (newVal !== searchQuery.value) {
    searchQuery.value = newVal || '';
  }
});

const isSelecting = ref(false);

// Watch input changes
watch(searchQuery, (newVal) => {
  if (newVal !== props.modelValue) {
    emit('update:modelValue', newVal);
  }

  // Only search if not currently selecting
  if (!isSelecting.value) {
    searchStocks(newVal, props.market);
    highlightedIndex.value = -1;
  }
});

// Watch results to reset highlight and show dropdown
watch(results, (newResults) => {
  highlightedIndex.value = -1;

  // Auto-show if we have results and input has content AND not selecting
  if (!isSelecting.value && newResults.length > 0 && searchQuery.value.trim().length > 0) {
    showResults.value = true;
  }
});

// Track focus state
const isFocused = ref(false);

const handleInput = () => {
  // User is typing, reset selection flag
  isSelecting.value = false;
  showResults.value = true;
};

const handleFocus = () => {
  isFocused.value = true;
  // Show results on focus if we have any
  if (results.value.length > 0 && searchQuery.value.trim().length > 0) {
    showResults.value = true;
  }
};

const selectResult = (result: StockSearchResult) => {
  isSelecting.value = true; // Set flag before updating query
  searchQuery.value = result.symbol;
  emit('update:modelValue', result.symbol);
  emit('select', result);
  showResults.value = false;

  // Reset flag after a delay slightly longer than debounce
  // This ensures any pending searches don't re-open the dropdown
  setTimeout(() => {
    isSelecting.value = false;
  }, 400);
};

// Keyboard navigation
const navigateResults = (direction: 'up' | 'down') => {
  if (!showResults.value || results.value.length === 0) return;

  if (direction === 'down') {
    highlightedIndex.value = (highlightedIndex.value + 1) % results.value.length;
  } else {
    highlightedIndex.value = (highlightedIndex.value - 1 + results.value.length) % results.value.length;
  }
};

const selectHighlighted = () => {
  if (highlightedIndex.value >= 0 && highlightedIndex.value < results.value.length) {
    const result = results.value[highlightedIndex.value];
    if (result) {
      selectResult(result);
    }
  }
};
</script>
