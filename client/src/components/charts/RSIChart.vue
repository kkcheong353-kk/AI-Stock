<template>
    <Card v-if="rsiSeries.length > 0" class="mb-6">
        <template #title>RSI 指標</template>

        <template #content>
            <apexchart type="line" height="200" :options="rsiOptions" :series="rsiSeries" />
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
    rsiSeries: ChartSeries[]
}>()

const rsiOptions = computed(() => ({
    chart: {
        type: 'line' as const,
        height: 200,
        toolbar: {
            show: false
        }
    },
    title: {
        text: 'RSI (相對強弱指標)',
        align: 'left' as const
    },
    xaxis: {
        type: 'datetime' as const
    },
    yaxis: {
        min: 0,
        max: 100,
        tickAmount: 4,
        labels: {
            formatter: (value: number) => value.toFixed(0)
        }
    },
    stroke: {
        width: 2,
        curve: 'smooth' as const
    },
    colors: ['#9C27B0'],
    annotations: {
        yaxis: [
            {
                y: 70,
                borderColor: '#FF4560',
                label: {
                    text: '超買 (70)',
                    style: {
                        color: '#fff',
                        background: '#FF4560'
                    }
                }
            },
            {
                y: 30,
                borderColor: '#00E396',
                label: {
                    text: '超賣 (30)',
                    style: {
                        color: '#fff',
                        background: '#00E396'
                    }
                }
            }
        ]
    }
}))
</script>
