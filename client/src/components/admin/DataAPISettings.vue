<template>
    <div class="data-api-settings">
        <!-- Header -->
        <div class="mb-4 flex justify-between items-center">
            <div>
                <h2 class="text-xl font-semibold">Data API 設定</h2>
                <p class="text-sm text-gray-600 dark:text-gray-400">管理市場數據提供商 (Alpha Vantage, Yahoo Finance) 的 API 金鑰
                </p>
            </div>
            <Button label="新增 Data Key" icon="pi pi-plus" @click="openCreateDialog" />
        </div>

        <!-- API Key List -->
        <DataTable :value="apiKeys" :loading="loading" stripedRows tableStyle="min-width: 50rem">
            <template #empty>
                <div class="text-center py-8 text-gray-500">
                    尚無 Data API 金鑰，請點擊上方按鈕新增。
                </div>
            </template>

            <!-- Status -->
            <Column field="isActive" header="狀態" style="width: 80px">
                <template #body="{ data }">
                    <ToggleSwitch v-model="data.isActive" @change="handleStatusChange(data)" />
                </template>
            </Column>

            <!-- Provider -->
            <Column field="provider" header="提供商" style="width: 150px">
                <template #body="{ data }">
                    <div class="flex items-center gap-2">
                        <span class="font-medium capitalize">{{ formatProvider(data.provider) }}</span>
                    </div>
                </template>
            </Column>

            <!-- Key (Masked) -->
            <Column field="key" header="金鑰 (已遮蔽)" style="width: 200px">
                <template #body="{ data }">
                    <span class="font-mono text-xs text-gray-500">{{ data.key }}</span>
                </template>
            </Column>

            <!-- Daily Limit -->
            <Column field="dailyLimit" header="每日限額" style="width: 120px">
                <template #body="{ data }">
                    <span v-if="data.dailyLimit">{{ data.dailyLimit }}</span>
                    <span v-else class="text-gray-400 text-sm">無限制</span>
                </template>
            </Column>

            <!-- Stats -->
            <Column header="使用統計" style="width: 150px">
                <template #body="{ data }">
                    <div class="text-xs space-y-1">
                        <div>使用: {{ data.usageCount }}</div>
                        <div v-if="data.errorCount > 0" class="text-red-500">錯誤: {{ data.errorCount }}</div>
                    </div>
                </template>
            </Column>

            <!-- Note -->
            <Column field="notes" header="備註" style="min-width: 150px">
                <template #body="{ data }">
                    <span class="text-sm text-gray-600 dark:text-gray-400 truncate block max-w-xs"
                        :title="data.notes">{{ data.notes }}</span>
                </template>
            </Column>

            <!-- Actions -->
            <Column header="操作" style="width: 120px" alignFrozen="right" frozen>
                <template #body="{ data }">
                    <div class="flex gap-2">
                        <Button icon="pi pi-pencil" severity="secondary" text rounded @click="openEditDialog(data)"
                            v-tooltip.top="'編輯設定'" />
                        <Button icon="pi pi-trash" severity="danger" text rounded @click="confirmDelete(data)"
                            v-tooltip.top="'刪除金鑰'" />
                    </div>
                </template>
            </Column>
        </DataTable>

        <!-- Create/Edit Dialog -->
        <Dialog v-model:visible="dialogVisible" :header="isEditing ? '編輯 Data API 金鑰' : '新增 Data API 金鑰'" modal
            class="w-full max-w-lg">
            <div class="flex flex-col gap-4 pt-4">

                <!-- Provider -->
                <div class="flex flex-col gap-2">
                    <label for="provider" class="font-medium">提供商</label>
                    <Select v-model="formData.provider" :options="providerOptions" optionLabel="label"
                        optionValue="value" placeholder="選擇提供商" id="provider" class="w-full" :disabled="isEditing" />
                </div>

                <!-- API Key -->
                <div class="flex flex-col gap-2">
                    <label for="key" class="font-medium">金鑰</label>
                    <div class="p-inputgroup">
                        <Password v-model="formData.key" :feedback="false" toggleMask placeholder="輸入 API Key" id="key"
                            class="w-full" :disabled="isEditing && !formData.updateKey" />
                        <Button v-if="isEditing && !formData.updateKey" icon="pi pi-pencil"
                            @click="formData.updateKey = true" v-tooltip="'修改金鑰'" />
                    </div>
                    <small v-if="isEditing && !formData.updateKey" class="text-gray-500">金鑰已隱藏，點擊筆圖示進行修改。</small>
                </div>

                <!-- Daily Limit -->
                <div class="flex flex-col gap-2">
                    <label for="dailyLimit" class="font-medium">每日限額 (選填)</label>
                    <InputNumber v-model="formData.dailyLimit" inputId="dailyLimit" :min="0" placeholder="無限制" />
                </div>

                <!-- Notes -->
                <div class="flex flex-col gap-2">
                    <label for="notes" class="font-medium">備註</label>
                    <Textarea v-model="formData.notes" rows="3" placeholder="備註 (選填)" />
                </div>

            </div>

            <template #footer>
                <Button label="取消" icon="pi pi-times" text @click="dialogVisible = false" />
                <Button label="確認" icon="pi pi-check" @click="saveKey" :loading="saving" />
            </template>
        </Dialog>

        <!-- Delete Confirmation -->
        <Dialog v-model:visible="deleteDialogVisible" header="確認刪除" modal class="w-full max-w-sm">
            <div class="flex items-center gap-3">
                <i class="pi pi-exclamation-triangle text-red-500 text-2xl"></i>
                <span>確定要刪除此 API 金鑰嗎？此操作無法撤銷。</span>
            </div>
            <template #footer>
                <Button label="取消" icon="pi pi-times" text @click="deleteDialogVisible = false" />
                <Button label="刪除" icon="pi pi-trash" severity="danger" @click="executeDelete" :loading="deleting" />
            </template>
        </Dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { useToast } from '@/composables/useToast';
import { useErrorHandler } from '@/composables/useErrorHandler';
import { useAppConfig } from '@/composables/useAppConfig';
import type { IDataApiKeyConfig } from '@/types/config';

// PrimeVue Components
import Button from 'primevue/button';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import ToggleSwitch from 'primevue/toggleswitch';
import Dialog from 'primevue/dialog';
import Select from 'primevue/select';
import Password from 'primevue/password';
import InputNumber from 'primevue/inputnumber';
import Textarea from 'primevue/textarea';
import api from '@/utils/axiosInstance';

const toast = useToast();
const { handleError } = useErrorHandler();
const { fetchAPIKeys, addLLMKey, updateAPIKey, deleteAPIKey } = useAppConfig(); // Note: addLLMKey is misnamed in composable, but specific addDataKey wasn't created, we should fix composable or reuse post endpoint manually? 
// Wait, useAppConfig in my previous step has addLLMKey but NOT addDataKey. I need to update useAppConfig or just use axios directly or generic addKey function.
// Let's check useAppConfig again.
// It has `addLLMKey`. I missed `addDataKey`.
// But I can use `api.post('/api/app-config/api-keys', { keyType: 'data', ... })` directly or update composable. 
// Ideally I should update composable. 
// I will implement a generic `addKey` in the component for now to save a step, or better, update the composable in next step if needed.
// Actually, I can just use `addLLMKey` logic but change keyType. 
// Let's check `useAppConfig` definition again.
// `async function addLLMKey(data: any) { await api.post(..., { keyType: 'llm', ...data }); }` -> hardcoded 'llm'.
// I need `addDataKey` or generic `addKey`.
// I will temporarily make a local fetch in this component for add, or update the composable. Updating composable is cleaner.

// Let's update Composable first?
// Or I can just import `api` here.


const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);
const apiKeys = ref<IDataApiKeyConfig[]>([]);

// Dialog control
const dialogVisible = ref(false);
const deleteDialogVisible = ref(false);
const isEditing = ref(false);
const selectedKeyId = ref<string | null>(null);

// Form Data
const formData = reactive({
    provider: 'alphaVantage',
    key: '',
    dailyLimit: null as number | null,
    notes: '',
    updateKey: false // Only for edit mode
});

// Options
const providerOptions = [
    { label: 'Alpha Vantage', value: 'alphaVantage' },
    { label: 'Yahoo Finance', value: 'yahooFinance' }
];

// Methods
const formatProvider = (val: string) => {
    if (val === 'alphaVantage') return 'Alpha Vantage';
    if (val === 'yahooFinance') return 'Yahoo Finance';
    return val;
}

const loadKeys = async () => {
    loading.value = true;
    try {
        const data = await fetchAPIKeys();
        apiKeys.value = data.data;
    } catch (error) {
        handleError(error, { defaultTitle: '無法載入 API 金鑰' });
    } finally {
        loading.value = false;
    }
};

const openCreateDialog = () => {
    isEditing.value = false;
    selectedKeyId.value = null;
    // Reset form
    formData.provider = 'alphaVantage';
    formData.key = '';
    formData.dailyLimit = null;
    formData.notes = '';
    formData.updateKey = true; // Always true for create
    dialogVisible.value = true;
};

const openEditDialog = (data: IDataApiKeyConfig) => {
    isEditing.value = true;
    selectedKeyId.value = data._id!;
    // Fill form
    formData.provider = data.provider;
    formData.key = data.key;
    formData.dailyLimit = data.dailyLimit || null;
    formData.notes = data.notes || '';
    formData.updateKey = false;
    dialogVisible.value = true;
};

const saveKey = async () => {
    if (formData.updateKey && !formData.key) {
        toast.add({ severity: 'warning', summary: '提示', detail: '請輸入 API 金鑰', life: 3000 });
        return;
    }

    saving.value = true;
    try {
        if (isEditing.value && selectedKeyId.value) {
            // Update
            const updateData: any = {
                dailyLimit: formData.dailyLimit,
                notes: formData.notes
            };
            if (formData.updateKey) {
                updateData.key = formData.key;
            }

            await updateAPIKey(selectedKeyId.value, 'data', updateData);
            toast.add({ severity: 'success', summary: '成功', detail: 'API 金鑰已更新', life: 3000 });
        } else {
            // Create
            // Manually calling api because useAppConfig lacks addDataKey
            await api.post('/api/app-config/api-keys', {
                keyType: 'data',
                provider: formData.provider,
                key: formData.key,
                dailyLimit: formData.dailyLimit,
                notes: formData.notes
            });

            toast.add({ severity: 'success', summary: '成功', detail: 'API 金鑰已新增', life: 3000 });
        }
        dialogVisible.value = false;
        loadKeys();
    } catch (error: any) {
        handleError(error, { defaultTitle: '儲存失敗' });
    } finally {
        saving.value = false;
    }
};

const handleStatusChange = async (data: IDataApiKeyConfig) => {
    try {
        await updateAPIKey(data._id!, 'data', { isActive: data.isActive });
        toast.add({ severity: 'success', summary: '成功', detail: `已${data.isActive ? '啟用' : '停用'}金鑰`, life: 2000 });
    } catch (error) {
        // Revert on error
        data.isActive = !data.isActive;
        handleError(error, { defaultTitle: '狀態更新失敗' });
    }
};

const confirmDelete = (data: IDataApiKeyConfig) => {
    selectedKeyId.value = data._id!;
    deleteDialogVisible.value = true;
};

const executeDelete = async () => {
    if (!selectedKeyId.value) return;

    deleting.value = true;
    try {
        await deleteAPIKey(selectedKeyId.value, 'data');
        toast.add({ severity: 'success', summary: '成功', detail: 'API 金鑰已刪除', life: 3000 });
        deleteDialogVisible.value = false;
        deleteDialogVisible.value = false;
        loadKeys();
    } catch (error) {
        handleError(error, { defaultTitle: '刪除失敗' });
    } finally {
        deleting.value = false;
    }
};

onMounted(() => {
    loadKeys();
});
</script>
