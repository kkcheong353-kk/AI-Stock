<template>
    <div class="data-cache-settings">
        <!-- Header -->
        <div class="mb-6">
            <h2 class="text-xl font-semibold">數據與快取 (Data & Cache)</h2>
            <p class="text-sm text-gray-600 dark:text-gray-400">管理數據格式、回溯期與系統快取策略</p>
        </div>

        <div v-if="loading" class="flex justify-center py-8">
            <i class="pi pi-spin pi-spinner text-4xl text-blue-500"></i>
        </div>

        <div v-else class="space-y-8 max-w-4xl">

            <!-- Data Formats -->
            <div
                class="p-6 bg-surface-0 dark:bg-surface-900 rounded-lg shadow-sm border border-surface-200 dark:border-surface-700">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-medium text-lg flex items-center gap-2">
                        <i class="pi pi-file text-primary"></i>
                        數據格式 (Data Formats)
                    </h3>
                    <Button label="更新格式" icon="pi pi-save" size="small" @click="saveFormats" :loading="savingFormats" />
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">股票數據格式 (Stock Data)</label>
                        <Select v-model="formats.stock" :options="formatOptions" optionLabel="label" optionValue="value"
                            class="w-full" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">指標數據格式 (Indicator Data)</label>
                        <Select v-model="formats.indicator" :options="formatOptions" optionLabel="label"
                            optionValue="value" class="w-full" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">新聞數據格式 (News Data)</label>
                        <Select v-model="formats.news" :options="formatOptions" optionLabel="label" optionValue="value"
                            class="w-full" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-medium">基本面數據格式 (Fundamentals)</label>
                        <Select v-model="formats.fundamentals" :options="formatOptions" optionLabel="label"
                            optionValue="value" class="w-full" />
                    </div>
                </div>
            </div>

            <!-- Data Lookback -->
            <div
                class="p-6 bg-surface-0 dark:bg-surface-900 rounded-lg shadow-sm border border-surface-200 dark:border-surface-700">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-medium text-lg flex items-center gap-2">
                        <i class="pi pi-history text-primary"></i>
                        數據回溯 (Data Lookback)
                    </h3>
                    <Button label="更新回溯" icon="pi pi-save" size="small" @click="saveLookback"
                        :loading="savingLookback" />
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div class="flex flex-col gap-2">
                        <label for="marketDataLookbackMonths" class="font-medium">市場數據回溯 (月)</label>
                        <InputNumber v-model="lookback.marketDataLookbackMonths" inputId="marketDataLookbackMonths"
                            :min="1" :max="24" showButtons class="w-full" suffix=" 個月" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label for="companyNewsLookbackDays" class="font-medium">公司新聞回溯 (天)</label>
                        <InputNumber v-model="lookback.companyNewsLookbackDays" inputId="companyNewsLookbackDays"
                            :min="1" :max="90" showButtons class="w-full" suffix=" 天" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label for="globalNewsLookbackDays" class="font-medium">全球新聞回溯 (天)</label>
                        <InputNumber v-model="lookback.globalNewsLookbackDays" inputId="globalNewsLookbackDays" :min="1"
                            :max="90" showButtons class="w-full" suffix=" 天" />
                    </div>
                </div>
            </div>

            <!-- Cache Settings -->
            <div
                class="p-6 bg-surface-0 dark:bg-surface-900 rounded-lg shadow-sm border border-surface-200 dark:border-surface-700">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-medium text-lg flex items-center gap-2">
                        <i class="pi pi-database text-primary"></i>
                        快取設定 (Cache Settings)
                    </h3>
                    <!-- Ideally we need a separate updateCache endpoint or update the partial config endpoint. 
                         The composable has individual updates. I should probably add updateCacheSettings to my composable or use direct API.
                         Wait, the admin_recovery_plan.md said "PUT /api/app-config (partial update)" for cache.
                         But useAppConfig.ts I created ONLY implemented specific updates (virtualModes, analysisParams, dataFormats, dataLookback).
                         I missed updateCacheSettings in useAppConfig.ts. 
                         I will address this by adding it to useAppConfig.ts or just using Axios here. 
                         Using Axios here for expediency is acceptable for now, or assume I'll fix composable later. 
                         I'll use axios directly here to save steps. -->
                    <Button label="更新快取" icon="pi pi-save" size="small" @click="saveCache" :loading="savingCache" />
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div class="flex flex-col gap-2">
                        <label for="apiCacheExpiryMs" class="font-medium">API 快取過期時間 (毫秒)</label>
                        <InputNumber v-model="cache.apiCacheExpiryMs" inputId="apiCacheExpiryMs" :min="0"
                            class="w-full" />
                        <small class="text-gray-500">預設: 300000 (5分鐘)</small>
                    </div>
                    <div
                        class="flex items-center justify-between p-4 border rounded border-gray-200 dark:border-gray-700">
                        <div class="flex flex-col">
                            <span class="font-medium">Phase Separation</span>
                            <small class="text-gray-500">依據市場階段隔離快取</small>
                        </div>
                        <ToggleSwitch v-model="cache.usePhaseSeparation" />
                    </div>
                </div>
            </div>

            <!-- Danger Zone -->
            <div class="p-6 border border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-800 rounded-lg">
                <h3 class="font-medium text-lg text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
                    <i class="pi pi-exclamation-triangle"></i>
                    危險區域 (Danger Zone)
                </h3>
                <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    重置系統設定將會把所有設定 (含 API 金鑰、虛擬模式、參數) 恢復為系統預設值。此操作無法撤銷。
                </p>
                <div class="flex justify-end">
                    <Button label="重置系統設定" icon="pi pi-refresh" severity="danger" outlined @click="confirmReset" />
                </div>
            </div>

        </div>

        <!-- Reset Confirmation -->
        <Dialog v-model:visible="resetDialogVisible" header="⚠️ 確認重置系統" modal class="w-full max-w-sm">
            <div class="flex items-center gap-3">
                <i class="pi pi-exclamation-triangle text-red-500 text-3xl"></i>
                <div class="flex flex-col">
                    <span class="font-bold text-red-600">警告：此操作不可逆！</span>
                    <span class="text-sm mt-1">所有 API 金鑰與設定都將遺失，系統將恢復到初始狀態。</span>
                </div>
            </div>
            <template #footer>
                <Button label="取消" icon="pi pi-times" text @click="resetDialogVisible = false" />
                <Button label="確認重置" icon="pi pi-check" severity="danger" @click="executeReset" :loading="resetting" />
            </template>
        </Dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, reactive } from 'vue';
import { useToast } from '@/composables/useToast';
import { useErrorHandler } from '@/composables/useErrorHandler';
import { useAppConfig } from '@/composables/useAppConfig';

// PrimeVue Components
import Button from 'primevue/button';
import Select from 'primevue/select';
import InputNumber from 'primevue/inputnumber';
import ToggleSwitch from 'primevue/toggleswitch';
import Dialog from 'primevue/dialog';

const toast = useToast();
const { handleError } = useErrorHandler();
const { fetchConfig, updateDataFormats, updateDataLookback, updateCacheSettings, resetToDefaults } = useAppConfig();

const loading = ref(false);
const savingFormats = ref(false);
const savingLookback = ref(false);
const savingCache = ref(false);
const resetting = ref(false);
const resetDialogVisible = ref(false);

const formatOptions = [
    { label: 'JSON', value: 'json' },
    { label: 'CSV', value: 'csv' }
];

const formats = reactive({
    stock: 'csv',
    indicator: 'csv',
    news: 'json',
    fundamentals: 'json'
});

const lookback = reactive({
    marketDataLookbackMonths: 3,
    companyNewsLookbackDays: 7,
    globalNewsLookbackDays: 7
});

const cache = reactive({
    usePhaseSeparation: false,
    apiCacheExpiryMs: 300000
});

const loadSettings = async () => {
    loading.value = true;
    try {
        const config = await fetchConfig();
        if (config) {
            if (config.dataFormats) Object.assign(formats, config.dataFormats);
            if (config.analysisParams) {
                lookback.marketDataLookbackMonths = config.analysisParams.marketDataLookbackMonths;
                lookback.companyNewsLookbackDays = config.analysisParams.companyNewsLookbackDays;
                lookback.globalNewsLookbackDays = config.analysisParams.globalNewsLookbackDays;
            }
            if (config.cacheSettings) Object.assign(cache, config.cacheSettings);
        }
    } catch (error) {
        handleError(error, { defaultTitle: '無法載入設定' });
    } finally {
        loading.value = false;
    }
};

const saveFormats = async () => {
    savingFormats.value = true;
    try {
        await updateDataFormats(formats);
        toast.add({ severity: 'success', summary: '成功', detail: '數據格式已更新', life: 3000 });
    } catch (error) {
        handleError(error, { defaultTitle: '儲存失敗' });
    } finally {
        savingFormats.value = false;
    }
};

const saveLookback = async () => {
    savingLookback.value = true;
    try {
        await updateDataLookback({
            marketDataMonths: lookback.marketDataLookbackMonths,
            companyNewsDays: lookback.companyNewsLookbackDays,
            globalNewsDays: lookback.globalNewsLookbackDays
        });
        toast.add({ severity: 'success', summary: '成功', detail: '回溯設定已更新', life: 3000 });
    } catch (error) {
        handleError(error, { defaultTitle: '儲存失敗' });
    } finally {
        savingLookback.value = false;
    }
};

const saveCache = async () => {
    savingCache.value = true;
    try {
        await updateCacheSettings(cache);
        toast.add({ severity: 'success', summary: '成功', detail: '快取設定已更新', life: 3000 });
    } catch (error) {
        handleError(error, { defaultTitle: '儲存失敗' });
    } finally {
        savingCache.value = false;
    }
};

const confirmReset = () => {
    resetDialogVisible.value = true;
};

const executeReset = async () => {
    resetting.value = true;
    try {
        await resetToDefaults();
        toast.add({ severity: 'success', summary: '成功', detail: '系統已重置為預設值', life: 3000 });
        resetDialogVisible.value = false;
        loadSettings();
    } catch (error) {
        handleError(error, { defaultTitle: '重置失敗' });
    } finally {
        resetting.value = false;
    }
};

onMounted(() => {
    loadSettings();
});
</script>
