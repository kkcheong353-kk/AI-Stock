<template>
    <Card v-if="atrSeries.length > 0" class="mb-6">
        <template #title>ATR 指標</template>

        <template #content>
            <apexchart type="line" height="200" :options="atrOptions" :series="atrSeries" />
        </template>
    </Card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Card from 'primevue/card'

interface ChartDataPoint {
    x: number
    y: number | number[]
}

interface ChartSeries {
    name: string
    type?: string
    data: ChartDataPoint[]
}

const props = defineProps<{
    atrSeries: ChartSeries[]
}>()

const atrOptions = computed(() => ({
    chart: {
        type: 'line' as const,
        height: 200,
        toolbar: {
            show: false
        }
    },
    title: {
        text: 'ATR (平均真實波幅)',
        align: 'left' as const
    },
    xaxis: {
        type: 'datetime' as const
    },
    yaxis: {
        labels: {
            formatter: (value: number) => value.toFixed(2)
        }
    },
    stroke: {
        width: 2,
        curve: 'smooth' as const
    },
    colors: ['#FF6384']
}))
</script>
