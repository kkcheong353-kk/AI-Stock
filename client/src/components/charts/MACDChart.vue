<template>
    <Card v-if="macdSeries.length > 0" class="mb-0!" :pt="{ body: { class: 'py-0!' } }">
        <!-- <template #title>
            <div class="text-lg font-semibold text-gray-700">MACD (平均趨同/趨異指標)</div>
        </template> -->
        <template #content>
            <apexchart ref="chartRef" type="line" height="200" :options="macdOptions" :series="macdSeries" />
        </template>
    </Card>
</template>

<script setup lang="ts">
import { ref } from "vue";
import Card from "primevue/card";
import type { ChartSeries } from "@/types";

defineProps<{
    macdSeries: ChartSeries[];
    macdOptions: any;
}>();

const chartRef = ref();

// Expose chart ref for parent component to access
defineExpose({
    chartRef,
});
</script>
