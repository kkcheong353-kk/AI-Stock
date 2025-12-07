<template>
    <Card v-if="chartSeries.length > 0" class="mb-0!" :pt="{ body: { class: 'py-0!' } }">
        <template #title>
            <div class="flex items-center justify-between">
                <span>{{ ticker }} 股價走勢圖</span>
            </div>
        </template>

        <template #content>
            <apexchart ref="chartRef" type="candlestick" height="400" :options="chartOptions" :series="chartSeries" />
        </template>
    </Card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Card from 'primevue/card'
import type { ChartDataPoint, ChartSeries } from '@/types'

const props = defineProps<{
    ticker: string
    chartSeries: ChartSeries[]
    chartOptions?: any
}>()

const chartRef = ref<any>(null)

defineExpose({
    chartElement: computed(() => chartRef.value?.$el),
    chart: computed(() => chartRef.value?.chart) // ApexCharts 實例
})
</script>
