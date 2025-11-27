<template>
    <Card v-if="chartSeries.length > 0" class="mb-6">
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
    ticker: string
    chartSeries: ChartSeries[]
}>()

const chartOptions = computed(() => ({
    chart: {
        type: 'candlestick' as const,
        height: 400,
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
        },
        zoom: {
            enabled: true,
            type: 'x' as const,
            autoScaleYaxis: true
        }
    },
    title: {
        text: '技術分析圖表',
        align: 'left' as const
    },
    xaxis: {
        type: 'datetime' as const,
        labels: {
            datetimeFormatter: {
                year: 'yyyy',
                month: 'MMM \'yy',
                day: 'dd MMM',
                hour: 'HH:mm'
            }
        }
    },
    yaxis: {
        tooltip: {
            enabled: true
        },
        labels: {
            formatter: (value: number) => value.toFixed(2)
        }
    },
    tooltip: {
        enabled: true,
        shared: true,
        intersect: false
    },
    legend: {
        show: true,
        position: 'top' as const,
        horizontalAlign: 'left' as const
    },
    stroke: {
        width: [2, 2, 2, 2, 2, 2, 1],
        curve: 'straight' as const
    },
    colors: ['#008FFB', '#00E396', '#FEB019', '#FF4560', '#775DD0', '#546E7A', '#26a69a'],
    plotOptions: {
        candlestick: {
            colors: {
                upward: '#26a69a',
                downward: '#ef5350'
            }
        }
    }
}))

const chartRef = ref<any>(null)

defineExpose({
    chartElement: computed(() => chartRef.value?.$el)
})
</script>
