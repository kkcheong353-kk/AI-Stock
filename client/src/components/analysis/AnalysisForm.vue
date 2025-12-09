<template>
    <Card>
        <template #title>
            <h1 class="text-2xl font-bold text-primary dark:text-primary-400">股票分析工具</h1>
        </template>

        <template #content>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="flex flex-col">
                    <label for="ticker" class="mb-2 font-medium">股票代碼</label>
                    <StockSearchInput id="ticker" v-model="localTicker"
                        :market="localMarket === 'ALL' ? '' : localMarket" placeholder="例如: NVDA"
                        @select="handleStockSelect" />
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
import InputText from 'primevue/inputtext' // Keeping it if used elsewhere, or check if needed
import StockSearchInput from '@/components/ui/StockSearchInput.vue'
import DatePicker from 'primevue/datepicker'
import Button from 'primevue/button'
import Select from 'primevue/select'

const props = defineProps<{
    loading: boolean
}>()

const emit = defineEmits<{
    analyze: [ticker: string, date: Date, marketType: string]
}>()

//const localTicker = ref(import.meta.env.PROD ? '' : 'NVDA')
const localTicker = ref('')
const localDate = ref<Date>(new Date())
const localMarket = ref('ALL')
const marketOptions = ref([
    { label: '全部', value: 'ALL' },
    { label: '美股', value: 'US' },
    { label: '港股', value: 'HK' },
    { label: '陸股', value: 'CN' },
    { label: '台股', value: 'TW' },
    { label: '日股', value: 'JP' },
    { label: '韓股', value: 'KR' }
])

const canAnalyze = computed(() => {
    return localTicker.value && localDate.value && localMarket.value
})

function handleAnalyze() {
    if (canAnalyze.value && localDate.value) {
        emit('analyze', localTicker.value, localDate.value, localMarket.value === 'ALL' ? '' : localMarket.value)
    }
}

function handleStockSelect(result: any) {
    if (result.market) {
        // Map backend market codes to frontend options if necessary
        // Assuming backend returns US, HK, CN etc which matches
        // But our options are US, HK, TW. Need to check if TW is supported or if backend returns TW.
        // Assuming partial match for now or just set if valid
        const validMarkets = marketOptions.value.map(o => o.value);
        if (validMarkets.includes(result.market)) {
            localMarket.value = result.market;
        }
    }
}
</script>
