<template>
    <div class="analysis-params-settings">
        <!-- Header -->
        <div class="mb-6 flex justify-between items-center">
            <div>
                <h2 class="text-xl font-semibold">分析參數 (Analysis Parameters)</h2>
                <p class="text-sm text-gray-600 dark:text-gray-400">設定 AI 分析過程中的各項參數限制</p>
            </div>
            <Button label="更新參數" icon="pi pi-save" @click="saveSettings" :loading="saving" />
        </div>

        <div v-if="loading" class="flex justify-center py-8">
            <i class="pi pi-spin pi-spinner text-4xl text-blue-500"></i>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">

            <!-- Debate Rounds -->
            <div class="space-y-6">
                <div
                    class="p-4 bg-surface-50 dark:bg-surface-900 rounded-lg border border-surface-200 dark:border-surface-700">
                    <h3 class="font-medium text-lg mb-4 flex items-center gap-2">
                        <i class="pi pi-comments text-primary"></i>
                        辯論設定
                    </h3>

                    <div class="flex flex-col gap-6">
                        <div class="flex flex-col gap-2">
                            <label for="maxDebateRounds" class="font-medium">最大辯論輪次 (Max Debate Rounds)</label>
                            <InputNumber v-model="localParams.maxDebateRounds" inputId="maxDebateRounds" :min="1"
                                :max="10" showButtons buttonLayout="horizontal" class="w-full"
                                incrementButtonIcon="pi pi-plus" decrementButtonIcon="pi pi-minus" />
                            <small class="text-gray-500">決定 AI 角色間進行一般性辯論的最大回數 (1-10)</small>
                        </div>

                        <div class="flex flex-col gap-2">
                            <label for="maxRiskDebateRounds" class="font-medium">最大風險辯論輪次 (Max Risk Debate
                                Rounds)</label>
                            <InputNumber v-model="localParams.maxRiskDebateRounds" inputId="maxRiskDebateRounds"
                                :min="1" :max="10" showButtons buttonLayout="horizontal" class="w-full"
                                incrementButtonIcon="pi pi-plus" decrementButtonIcon="pi pi-minus" />
                            <small class="text-gray-500">決定 AI 角色間進行風險議題辯論的最大回數 (1-10)</small>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Other Settings -->
            <div class="space-y-6">
                <div
                    class="p-4 bg-surface-50 dark:bg-surface-900 rounded-lg border border-surface-200 dark:border-surface-700">
                    <h3 class="font-medium text-lg mb-4 flex items-center gap-2">
                        <i class="pi pi-search text-primary"></i>
                        搜尋設定
                    </h3>

                    <div class="flex flex-col gap-6">
                        <div class="flex flex-col gap-2">
                            <label for="googleNewsMaxPages" class="font-medium">Google News 最大頁數</label>
                            <InputNumber v-model="localParams.googleNewsMaxPages" inputId="googleNewsMaxPages" :min="1"
                                :max="10" showButtons buttonLayout="horizontal" class="w-full"
                                incrementButtonIcon="pi pi-plus" decrementButtonIcon="pi pi-minus" />
                            <small class="text-gray-500">爬取 Google News 搜尋結果的最大頁數限制 (1-10)</small>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { useToast } from '@/composables/useToast';
import { useErrorHandler } from '@/composables/useErrorHandler';
import { useAppConfig } from '@/composables/useAppConfig';

// PrimeVue Components
import Button from 'primevue/button';
import InputNumber from 'primevue/inputnumber';

const toast = useToast();
const { handleError } = useErrorHandler();
const { fetchConfig, updateAnalysisParams } = useAppConfig();

const loading = ref(false);
const saving = ref(false);

const localParams = reactive({
    maxDebateRounds: 2,
    maxRiskDebateRounds: 1,
    googleNewsMaxPages: 5
});

const loadSettings = async () => {
    loading.value = true;
    try {
        const config = await fetchConfig();
        if (config && config.analysisParams) {
            Object.assign(localParams, config.analysisParams);
        }
    } catch (error) {
        handleError(error, { defaultTitle: '無法載入分析參數' });
    } finally {
        loading.value = false;
    }
};

const saveSettings = async () => {
    saving.value = true;
    try {
        await updateAnalysisParams(localParams);
        toast.add({ severity: 'success', summary: '成功', detail: '分析參數已更新', life: 3000 });
    } catch (error) {
        handleError(error, { defaultTitle: '儲存失敗' });
    } finally {
        saving.value = false;
    }
};

onMounted(() => {
    loadSettings();
});
</script>
