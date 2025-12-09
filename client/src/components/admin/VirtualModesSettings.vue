<template>
    <div class="virtual-modes-settings">
        <!-- Header -->
        <div class="mb-6 flex justify-between items-center">
            <div>
                <h2 class="text-xl font-semibold">虛擬模式 (Virtual Modes)</h2>
                <p class="text-sm text-gray-600 dark:text-gray-400">啟用後將使用模擬數據，不消耗 API 額度。適合測試與開發使用。</p>
            </div>
            <Button label="更新設定" icon="pi pi-save" @click="saveSettings" :loading="saving" />
        </div>

        <div v-if="loading" class="flex justify-center py-8">
            <i class="pi pi-spin pi-spinner text-4xl text-blue-500"></i>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

            <!-- Data Sources -->
            <Card class="shadow-sm">
                <template #title>數據來源</template>
                <template #content>
                    <div class="flex flex-col gap-4">
                        <div class="flex items-center justify-between">
                            <label for="market" class="font-medium cursor-pointer" @click="toggle('market')">Market
                                Data</label>
                            <ToggleSwitch v-model="modes.market" inputId="market" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="news" class="font-medium cursor-pointer" @click="toggle('news')">News
                                Data</label>
                            <ToggleSwitch v-model="modes.news" inputId="news" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="fundamentals" class="font-medium cursor-pointer"
                                @click="toggle('fundamentals')">Fundamentals</label>
                            <ToggleSwitch v-model="modes.fundamentals" inputId="fundamentals" />
                        </div>
                    </div>
                </template>
            </Card>

            <!-- Roles -->
            <Card class="shadow-sm">
                <template #title>分析角色</template>
                <template #content>
                    <div class="flex flex-col gap-4">
                        <div class="flex items-center justify-between">
                            <label for="bull" class="font-medium cursor-pointer" @click="toggle('bull')">Bull
                                (看多)</label>
                            <ToggleSwitch v-model="modes.bull" inputId="bull" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="bear" class="font-medium cursor-pointer" @click="toggle('bear')">Bear
                                (看空)</label>
                            <ToggleSwitch v-model="modes.bear" inputId="bear" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="researchManager" class="font-medium cursor-pointer"
                                @click="toggle('researchManager')">Manager</label>
                            <ToggleSwitch v-model="modes.researchManager" inputId="researchManager" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="trader" class="font-medium cursor-pointer"
                                @click="toggle('trader')">Trader</label>
                            <ToggleSwitch v-model="modes.trader" inputId="trader" />
                        </div>
                    </div>
                </template>
            </Card>

            <!-- Risk Preference -->
            <Card class="shadow-sm">
                <template #title>風險偏好</template>
                <template #content>
                    <div class="flex flex-col gap-4">
                        <div class="flex items-center justify-between">
                            <label for="risky" class="font-medium cursor-pointer" @click="toggle('risky')">Risky</label>
                            <ToggleSwitch v-model="modes.risky" inputId="risky" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="safe" class="font-medium cursor-pointer" @click="toggle('safe')">Safe</label>
                            <ToggleSwitch v-model="modes.safe" inputId="safe" />
                        </div>
                        <div class="flex items-center justify-between">
                            <label for="neutral" class="font-medium cursor-pointer"
                                @click="toggle('neutral')">Neutral</label>
                            <ToggleSwitch v-model="modes.neutral" inputId="neutral" />
                        </div>
                    </div>
                </template>
            </Card>

            <!-- Risk Judge -->
            <Card class="shadow-sm">
                <template #title>風險評估</template>
                <template #content>
                    <div class="flex flex-col gap-4">
                        <div class="flex items-center justify-between">
                            <label for="riskJudge" class="font-medium cursor-pointer" @click="toggle('riskJudge')">Risk
                                Judge</label>
                            <ToggleSwitch v-model="modes.riskJudge" inputId="riskJudge" />
                        </div>
                    </div>
                </template>
            </Card>

        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { useToast } from '@/composables/useToast';
import { useErrorHandler } from '@/composables/useErrorHandler';
import { useAppConfig } from '@/composables/useAppConfig';

// PrimeVue Components
import Card from 'primevue/card';
import Button from 'primevue/button';
import ToggleSwitch from 'primevue/toggleswitch';

const toast = useToast();
const { handleError } = useErrorHandler();
const { fetchConfig, updateVirtualModes } = useAppConfig();

const loading = ref(false);
const saving = ref(false);

const modes = reactive({
    market: false,
    news: false,
    fundamentals: false,
    bull: false,
    bear: false,
    researchManager: false,
    trader: false,
    risky: false,
    safe: false,
    neutral: false,
    riskJudge: false
});

const loadSettings = async () => {
    loading.value = true;
    try {
        const config = await fetchConfig();
        if (config && config.virtualModes) {
            Object.assign(modes, config.virtualModes);
        }
    } catch (error) {
        handleError(error, { defaultTitle: '無法載入虛擬模式設定' });
    } finally {
        loading.value = false;
    }
};

const saveSettings = async () => {
    saving.value = true;
    try {
        await updateVirtualModes(modes);
        toast.add({ severity: 'success', summary: '成功', detail: '虛擬模式設定已更新', life: 3000 });
    } catch (error) {
        handleError(error, { defaultTitle: '儲存失敗' });
    } finally {
        saving.value = false;
    }
};

const toggle = (key: keyof typeof modes) => {
    modes[key] = !modes[key];
};

onMounted(() => {
    loadSettings();
});
</script>
