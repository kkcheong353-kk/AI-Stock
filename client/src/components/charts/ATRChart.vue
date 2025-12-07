<template>
    <Card v-if="atrSeries.length > 0" class="mb-0!" :pt="{ body: { class: 'py-0!' } }">
        <!-- <template #title>ATR 指標</template> -->

        <template #content>
            <apexchart ref="chartRef" type="line" height="200" :options="atrOptions" :series="atrSeries" />
        </template>
    </Card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Card from 'primevue/card'
import type { ChartDataPoint, ChartSeries } from '@/types'

const props = defineProps<{
    atrSeries: ChartSeries[]
    atrOptions?: any
}>()

const chartRef = ref<any>(null)

defineExpose({
    chartElement: computed(() => chartRef.value?.$el),
    chart: computed(() => chartRef.value?.chart)
})
</script>
