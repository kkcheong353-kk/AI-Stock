<template>
  <div class="p-4 max-w-6xl mx-auto">
    <div class="mb-6 flex items-center justify-between">
      <h1 class="text-3xl font-bold text-surface-900 dark:text-surface-0">設定</h1>
    </div>

    <Tabs value="personal">
      <TabList>
        <Tab value="personal">個人設定</Tab>
        <Tab value="system" v-if="authStore.isAdmin">系統設定 (Admin)</Tab>
      </TabList>
      <TabPanels>
        <!-- Personal Settings Panel -->
        <TabPanel value="personal">
          <Card>
            <template #title>個人偏好設定</template>
            <template #content>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Theme & Language -->
                <div class="space-y-4">
                  <h3 class="text-lg font-semibold text-surface-700 dark:text-surface-200 border-b pb-2">介面外觀</h3>
                  <div class="field">
                    <label class="block mb-2 font-medium">主題模式</label>
                    <Select v-model="userConfig.theme" :options="themeOptions" optionLabel="label" optionValue="value"
                      class="w-full" />
                  </div>
                  <div class="field">
                    <label class="block mb-2 font-medium">語言</label>
                    <Select v-model="userConfig.language" :options="languageOptions" optionLabel="label"
                      optionValue="value" class="w-full" />
                  </div>
                </div>

                <!-- Analysis Preferences -->
                <div class="space-y-4">
                  <h3 class="text-lg font-semibold text-surface-700 dark:text-surface-200 border-b pb-2">分析偏好</h3>
                  <div class="field">
                    <label class="block mb-2 font-medium">預設市場</label>
                    <Select v-model="userConfig.defaultMarket" :options="marketOptions" optionLabel="label"
                      optionValue="value" class="w-full" />
                  </div>
                  <div class="field flex items-center justify-between mt-6">
                    <label class="font-medium">自動匯出 PDF</label>
                    <ToggleSwitch v-model="userConfig.autoExportPdf" />
                  </div>
                </div>

                <!-- Notifications -->
                <div class="space-y-4 md:col-span-2">
                  <h3 class="text-lg font-semibold text-surface-700 dark:text-surface-200 border-b pb-2">通知設定</h3>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="field flex items-center justify-between">
                      <label class="font-medium">Email 通知</label>
                      <ToggleSwitch v-model="userConfig.notifications.email" />
                    </div>
                    <div class="field flex items-center justify-between">
                      <label class="font-medium">瀏覽器通知</label>
                      <ToggleSwitch v-model="userConfig.notifications.browser" />
                    </div>
                  </div>
                </div>
              </div>
              <div class="flex justify-end mt-6">
                <Button label="儲存個人設定" icon="pi pi-save" @click="saveUserConfig" :loading="savingUser" />
              </div>
            </template>
          </Card>
        </TabPanel>

        <!-- System Settings Panel (Admin Only) -->
        <TabPanel value="system" v-if="authStore.isAdmin">
          <div class="space-y-6">
            <!-- API Keys Management -->
            <Card>
              <template #title>API 金鑰管理</template>
              <template #content>
                <DataTable :value="apiKeys" stripedRows class="p-datatable-sm">
                  <Column field="provider" header="提供商"></Column>
                  <Column field="key" header="金鑰 (已遮蔽)">
                    <template #body="slotProps">
                      <code>{{ slotProps.data.key }}</code>
                    </template>
                  </Column>
                  <Column field="notes" header="備註"></Column>
                  <Column field="isActive" header="狀態">
                    <template #body="slotProps">
                      <Tag :severity="slotProps.data.isActive ? 'success' : 'danger'"
                        :value="slotProps.data.isActive ? '啟用' : '停用'" />
                    </template>
                  </Column>
                  <Column field="usageCount" header="使用次數"></Column>
                  <Column header="操作">
                    <template #body="slotProps">
                      <div class="flex gap-2">
                        <Button icon="pi pi-pencil" text rounded severity="info" @click="openEditDialog(slotProps.data)"
                          v-tooltip.top="'編輯'" />
                        <Button icon="pi pi-power-off" text rounded
                          :severity="slotProps.data.isActive ? 'danger' : 'success'"
                          @click="toggleApiKey(slotProps.data)" v-tooltip.top="'切換狀態'" />
                        <Button icon="pi pi-trash" text rounded severity="danger" @click="deleteApiKey(slotProps.data)"
                          v-tooltip.top="'刪除'" />
                      </div>
                    </template>
                  </Column>
                </DataTable>

                <div class="mt-4 border-t pt-4 flex justify-end">
                  <Button label="新增 API 金鑰" icon="pi pi-plus" @click="openAddDialog" />
                </div>

                <Dialog v-model:visible="apiKeyDialogVisible"
                  :header="apiKeyDialogMode === 'add' ? '新增 API 金鑰' : '編輯 API 金鑰'" modal class="w-full md:w-1/2">
                  <div class="flex flex-col gap-4">
                    <div class="field">
                      <label class="block mb-2 font-medium">提供商</label>
                      <Select v-model="newApiKey.provider" :options="providerOptions" optionLabel="label"
                        optionValue="value" class="w-full" placeholder="選擇提供商"
                        :disabled="apiKeyDialogMode === 'edit'" />
                    </div>
                    <div class="field">
                      <label class="block mb-2 font-medium">金鑰</label>
                      <InputText v-model="newApiKey.key" class="w-full" placeholder="輸入 API Key"
                        :disabled="apiKeyDialogMode === 'edit'" />
                      <small v-if="apiKeyDialogMode === 'edit'" class="text-surface-500">金鑰無法編輯，請刪除後重新新增</small>
                    </div>
                    <div class="field">
                      <label class="block mb-2 font-medium">備註</label>
                      <Textarea v-model="newApiKey.notes" rows="3" class="w-full" placeholder="備註 (選填)" />
                    </div>
                  </div>
                  <template #footer>
                    <Button label="取消" icon="pi pi-times" text @click="closeDialog" />
                    <Button label="確認" icon="pi pi-check" @click="saveApiKey"
                      :disabled="!newApiKey.provider || !newApiKey.key" />
                  </template>
                </Dialog>
              </template>
            </Card>

            <!-- Virtual Modes -->
            <Card>
              <template #title>虛擬模式 (Virtual Modes)</template>
              <template #subtitle>啟用後將使用模擬數據，不消耗 API 額度</template>
              <template #content>
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  <div v-for="(enabled, mode) in appConfig.virtualModes" :key="mode"
                    class="flex items-center justify-between p-3 border rounded-lg bg-surface-50 dark:bg-surface-800">
                    <span class="font-medium capitalize">{{ formatModeName(mode) }}</span>
                    <ToggleSwitch v-model="appConfig.virtualModes[mode]" />
                  </div>
                </div>
                <div class="flex justify-end mt-4">
                  <Button label="更新虛擬模式" icon="pi pi-refresh" @click="updateAppConfig('virtualModes')"
                    :loading="savingApp.virtualModes" />
                </div>
              </template>
            </Card>

            <!-- Analysis Parameters -->
            <Card>
              <template #title>分析參數</template>
              <template #content>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div class="field">
                    <label class="block mb-2 font-medium">最大辯論輪次</label>
                    <InputNumber v-model="appConfig.analysisParams.maxDebateRounds" showButtons :min="1" :max="10"
                      class="w-full" />
                  </div>
                  <div class="field">
                    <label class="block mb-2 font-medium">預設 LLM 模型</label>
                    <Select v-model="appConfig.analysisParams.defaultLlmModel" :options="llmModelOptions"
                      class="w-full" />
                  </div>
                  <div class="field">
                    <label class="block mb-2 font-medium">溫度 (Temperature)</label>
                    <InputNumber v-model="appConfig.analysisParams.temperature" :min="0" :max="1" :step="0.1"
                      showButtons mode="decimal" :minFractionDigits="1" class="w-full" />
                  </div>
                </div>
                <div class="flex justify-end mt-4">
                  <Button label="更新分析參數" icon="pi pi-save" @click="updateAppConfig('analysisParams')"
                    :loading="savingApp.analysisParams" />
                </div>
              </template>
            </Card>

            <!-- Data & Cache Configuration -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <template #title>數據格式與回溯</template>
                <template #content>
                  <div class="space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                      <div class="field">
                        <label class="block mb-2 font-medium text-sm">股票數據格式</label>
                        <Select v-model="appConfig.dataFormats.stock" :options="dataFormatOptions" class="w-full" />
                      </div>
                      <div class="field">
                        <label class="block mb-2 font-medium text-sm">指標數據格式</label>
                        <Select v-model="appConfig.dataFormats.indicator" :options="dataFormatOptions" class="w-full" />
                      </div>
                    </div>
                    <div class="field">
                      <label class="block mb-2 font-medium text-sm">市場數據回溯 (月)</label>
                      <InputNumber v-model="appConfig.dataLookback.marketDataMonths" showButtons :min="1" suffix=" 月"
                        class="w-full" />
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                      <div class="field">
                        <label class="block mb-2 font-medium text-sm">公司新聞回溯 (天)</label>
                        <InputNumber v-model="appConfig.dataLookback.companyNewsDays" showButtons :min="1" suffix=" 天"
                          class="w-full" />
                      </div>
                      <div class="field">
                        <label class="block mb-2 font-medium text-sm">全球新聞回溯 (天)</label>
                        <InputNumber v-model="appConfig.dataLookback.globalNewsDays" showButtons :min="1" suffix=" 天"
                          class="w-full" />
                      </div>
                    </div>
                  </div>
                  <div class="flex justify-end mt-4 gap-2">
                    <Button label="更新格式" size="small" outlined @click="updateAppConfig('dataFormats')"
                      :loading="savingApp.dataFormats" />
                    <Button label="更新回溯" size="small" outlined @click="updateAppConfig('dataLookback')"
                      :loading="savingApp.dataLookback" />
                  </div>
                </template>
              </Card>

              <Card>
                <template #title>快取設定</template>
                <template #content>
                  <div class="space-y-4">
                    <div class="field">
                      <label class="block mb-2 font-medium">API 快取過期時間 (毫秒)</label>
                      <InputNumber v-model="appConfig.cache.apiExpiryMs" showButtons :step="60000" class="w-full" />
                      <small class="text-surface-500">{{ (appConfig.cache.apiExpiryMs / 3600000).toFixed(1) }}
                        小時</small>
                    </div>
                    <div class="field">
                      <label class="block mb-2 font-medium">分析報告快取過期時間 (毫秒)</label>
                      <InputNumber v-model="appConfig.cache.analysisExpiryMs" showButtons :step="60000"
                        class="w-full" />
                      <small class="text-surface-500">{{ (appConfig.cache.analysisExpiryMs / 3600000).toFixed(1) }}
                        小時</small>
                    </div>
                  </div>
                  <div class="flex justify-end mt-4">
                    <Button label="更新快取設定" icon="pi pi-save" @click="updateAppConfig('cache')"
                      :loading="savingApp.cache" />
                  </div>
                </template>
              </Card>
            </div>

            <!-- Danger Zone -->
            <Card class="border-red-200 dark:border-red-900 border-2">
              <template #title><span class="text-red-600 dark:text-red-400">危險區域</span></template>
              <template #content>
                <div class="flex items-center justify-between">
                  <div>
                    <h4 class="font-bold text-lg">重置系統設定</h4>
                    <p class="text-surface-600 dark:text-surface-400 text-sm">將所有系統設定恢復為預設值。此操作無法撤銷。</p>
                  </div>
                  <Button label="重置所有設定" severity="danger" icon="pi pi-exclamation-triangle" @click="confirmReset" />
                </div>
              </template>
            </Card>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import { useAuthStore } from '@/stores/authStore';
import { useAppConfig } from '@/composables/useAppConfig';
import { useUserConfig } from '@/composables/useUserConfig';
import { useErrorHandler } from '@/composables/useErrorHandler';
import type { IAppConfig, IUserConfig, IApiKey } from '@/types/config';

// Components
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import Card from 'primevue/card';
import Select from 'primevue/select';
import ToggleSwitch from 'primevue/toggleswitch';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import Button from 'primevue/button';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Tag from 'primevue/tag';
import Dialog from 'primevue/dialog';
import Textarea from 'primevue/textarea';

const authStore = useAuthStore();
const toast = useToast();
const confirm = useConfirm();
const { handleError } = useErrorHandler();

// Composables
const {
  getConfig: getAppConfig,
  updateConfig: updateAppConfigApi,
  getApiKeys,
  addApiKey: addApiKeyApi,
  updateApiKey: updateApiKeyApi,
  deleteApiKey: deleteApiKeyApi,
  resetConfig: resetConfigApi
} = useAppConfig();

const {
  getConfig: getUserConfig,
  updateConfig: updateUserConfigApi
} = useUserConfig();

// State
const loading = ref(false);
const savingUser = ref(false);
const savingApp = reactive({
  virtualModes: false,
  analysisParams: false,
  dataFormats: false,
  dataLookback: false,
  cache: false
});

// User Config
const userConfig = reactive<IUserConfig>({
  userId: '',
  theme: 'system',
  language: 'zh-TW',
  defaultMarket: 'US',
  notifications: { email: true, browser: true },
  autoExportPdf: false
});

// App Config (Admin)
const appConfig = reactive<IAppConfig>({
  virtualModes: {
    market: false, news: false, fundamentals: false, bull: false, bear: false,
    neutral: false, risky: false, safe: false, research_manager: false,
    risk_judge: false, trader: false
  },
  analysisParams: { maxDebateRounds: 3, defaultLlmModel: 'deep', temperature: 0.7 },
  dataFormats: { stock: 'json', indicator: 'json' },
  dataLookback: { marketDataMonths: 12, companyNewsDays: 7, globalNewsDays: 3 },
  cache: { apiExpiryMs: 86400000, analysisExpiryMs: 3600000 }
});

const apiKeys = ref<IApiKey[]>([]);
const newApiKey = reactive({ provider: '', key: '', notes: '' });
const apiKeyDialogVisible = ref(false);
const apiKeyDialogMode = ref<'add' | 'edit'>('add');
const editingApiKey = ref<IApiKey | null>(null);

// Options
const themeOptions = [
  { label: '淺色', value: 'light' },
  { label: '深色', value: 'dark' },
  { label: '系統預設', value: 'system' }
];
const languageOptions = [
  { label: '繁體中文', value: 'zh-TW' },
  { label: 'English', value: 'en-US' }
];
const marketOptions = [
  { label: '美股 (US)', value: 'US' },
  { label: '台股 (TW)', value: 'TW' },
  { label: '加密貨幣 (CRYPTO)', value: 'CRYPTO' }
];
const llmModelOptions = ['quick', 'deep', 'complex'];
const dataFormatOptions = ['json', 'csv'];
const providerOptions = [
  { label: 'Google (Gemini)', value: 'google' },
  { label: 'Alpha Vantage', value: 'alphaVantage' }
];

// Helpers
const formatModeName = (mode: string) => mode.replace(/_/g, ' ');

// Actions
const loadData = async () => {
  loading.value = true;
  try {
    // Load User Config
    const userRes = await getUserConfig();
    Object.assign(userConfig, userRes);

    // Load App Config if Admin
    if (authStore.isAdmin) {
      const appRes = await getAppConfig();
      Object.assign(appConfig, appRes);

      const keysRes = await getApiKeys();
      apiKeys.value = keysRes;
    }
  } catch (error) {
    handleError(error, { defaultTitle: '載入失敗' });
  } finally {
    loading.value = false;
  }
};

const saveUserConfig = async () => {
  savingUser.value = true;
  try {
    await updateUserConfigApi(userConfig);
    toast.add({ severity: 'success', summary: '儲存成功', detail: '個人設定已更新', life: 3000 });
    // Apply theme/language changes immediately if needed
  } catch (error) {
    handleError(error, { defaultTitle: '儲存失敗' });
  } finally {
    savingUser.value = false;
  }
};

const updateAppConfig = async (section: keyof IAppConfig) => {
  savingApp[section as keyof typeof savingApp] = true;
  try {
    await updateAppConfigApi(section, appConfig[section]);
    toast.add({ severity: 'success', summary: '更新成功', detail: `${section} 設定已更新`, life: 3000 });
  } catch (error) {
    handleError(error, { defaultTitle: '更新失敗' });
  } finally {
    savingApp[section as keyof typeof savingApp] = false;
  }
};

const openAddDialog = () => {
  apiKeyDialogMode.value = 'add';
  newApiKey.provider = '';
  newApiKey.key = '';
  newApiKey.notes = '';
  apiKeyDialogVisible.value = true;
};

const openEditDialog = (keyData: IApiKey) => {
  apiKeyDialogMode.value = 'edit';
  editingApiKey.value = keyData;
  newApiKey.provider = keyData.provider;
  newApiKey.key = keyData.key;
  newApiKey.notes = keyData.notes || '';
  apiKeyDialogVisible.value = true;
};

const closeDialog = () => {
  apiKeyDialogVisible.value = false;
  editingApiKey.value = null;
  newApiKey.provider = '';
  newApiKey.key = '';
  newApiKey.notes = '';
};

const saveApiKey = async () => {
  try {
    if (apiKeyDialogMode.value === 'add') {
      await addApiKeyApi(newApiKey.provider, newApiKey.key, newApiKey.notes);
      toast.add({ severity: 'success', summary: '新增成功', detail: 'API Key 已新增', life: 3000 });
    } else {
      // Edit mode
      if (editingApiKey.value) {
        await updateApiKeyApi(newApiKey.provider, newApiKey.key, editingApiKey.value.isActive, newApiKey.notes);
        toast.add({ severity: 'success', summary: '更新成功', detail: 'API Key 已更新', life: 3000 });
      }
    }
    apiKeys.value = await getApiKeys(); // Refresh
    closeDialog();
  } catch (error) {
    handleError(error, { defaultTitle: apiKeyDialogMode.value === 'add' ? '新增失敗' : '更新失敗' });
  }
};

const toggleApiKey = async (keyData: IApiKey) => {
  try {
    await updateApiKeyApi(keyData.provider, keyData.key, !keyData.isActive);
    toast.add({ severity: 'success', summary: '更新成功', detail: 'API Key 狀態已更新', life: 3000 });
    apiKeys.value = await getApiKeys(); // Refresh
  } catch (error) {
    handleError(error, { defaultTitle: '更新失敗' });
  }
};

const deleteApiKey = (keyData: IApiKey) => {
  confirm.require({
    message: '確定要刪除此 API Key 嗎？',
    header: '刪除確認',
    icon: 'pi pi-exclamation-triangle',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await deleteApiKeyApi(keyData.provider, keyData.key);
        toast.add({ severity: 'success', summary: '刪除成功', detail: 'API Key 已刪除', life: 3000 });
        apiKeys.value = await getApiKeys(); // Refresh
      } catch (error) {
        handleError(error, { defaultTitle: '刪除失敗' });
      }
    }
  });
};

const confirmReset = () => {
  confirm.require({
    message: '確定要重置所有系統設定嗎？這將清除所有自定義配置並恢復為預設值。',
    header: '危險操作',
    icon: 'pi pi-exclamation-triangle',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        const res = await resetConfigApi();
        Object.assign(appConfig, res);
        toast.add({ severity: 'success', summary: '重置成功', detail: '系統設定已恢復預設值', life: 3000 });
      } catch (error) {
        handleError(error, { defaultTitle: '重置失敗' });
      }
    }
  });
};

onMounted(() => {
  loadData();
});
</script>
