<template>
    <Card v-if="rsiSeries.length > 0" class="mb-0!" :pt="{ body: { class: 'py-0!' } }">
        <!-- <template #title>RSI 指標</template> -->

        <template #content>
            <apexchart ref="chartRef" type="line" height="200" :options="rsiOptions" :series="rsiSeries" />
        </template>
    </Card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Card from 'primevue/card'
import type { ChartDataPoint, ChartSeries } from '@/types'

const props = defineProps<{
    rsiSeries: ChartSeries[]
    rsiOptions?: any
}>()

const chartRef = ref<any>(null)

defineExpose({
    chartElement: computed(() => chartRef.value?.$el),
    chart: computed(() => chartRef.value?.chart)
})
</script>
