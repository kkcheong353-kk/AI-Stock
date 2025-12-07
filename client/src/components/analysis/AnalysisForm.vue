<template>
    <Card>
        <template #title>
            <h1 class="text-2xl font-bold text-primary dark:text-primary-400">股票分析工具</h1>
        </template>

        <template #content>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="flex flex-col">
                    <label for="ticker" class="mb-2 font-medium">股票代碼</label>
                    <InputText id="ticker" v-model="localTicker" placeholder="例如: NVDA" :disabled="loading" />
                </div>

                <div class="flex flex-col">
                    <label for="date" class="mb-2 font-medium">日期</label>
                    <DatePicker id="date" v-model="localDate" dateFormat="yy-mm-dd" :disabled="loading" fluid
                        showIcon />
                </div>

                <div class="flex flex-col">
                    <label for="market" class="mb-2 font-medium">市場類型</label>
                    <Select id="market" v-model="localMarket" :options="marketOptions" optionLabel="label"
                        optionValue="value" :disabled="loading" />
                </div>
            </div>

            <div class="flex justify-center gap-4">
                <Button @click="handleAnalyze" :disabled="loading || !canAnalyze" :loading="loading"
                    icon="pi pi-chart-line" label="開始分析" />
            </div>
        </template>
    </Card>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import DatePicker from 'primevue/datepicker'
import Button from 'primevue/button'
import Select from 'primevue/select'

const props = defineProps<{
    loading: boolean
}>()

const emit = defineEmits<{
    analyze: [ticker: string, date: Date, marketType: string]
}>()

const localTicker = ref(import.meta.env.PROD ? '' : 'NVDA')
const localDate = ref<Date>(new Date())
const localMarket = ref('US')
const marketOptions = ref([
    { label: '美股', value: 'US' },
    { label: '港股', value: 'HK' },
    { label: '台股', value: 'TW' }
])

const canAnalyze = computed(() => {
    return localTicker.value && localDate.value && localMarket.value
})

function handleAnalyze() {
    if (canAnalyze.value && localDate.value) {
        emit('analyze', localTicker.value, localDate.value, localMarket.value)
    }
}
</script>
