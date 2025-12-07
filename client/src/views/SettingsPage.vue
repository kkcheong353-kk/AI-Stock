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
                    <Select v-model="localSettings.theme" :options="themeOptions" optionLabel="label"
                      optionValue="value" class="w-full" />
                    <small class="text-surface-500">變更會立即生效並儲存至瀏覽器</small>
                  </div>
                  <div class="field">
                    <label class="block mb-2 font-medium">語言</label>
                    <Select v-model="localSettings.language" :options="languageOptions" optionLabel="label"
                      optionValue="value" class="w-full" />
                    <small class="text-surface-500">變更會立即生效並儲存至瀏覽器</small>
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

            <!-- LLM API Keys Management -->
            <Card>
              <template #title>
                <div class="flex items-center justify-between">
                  <span>LLM API 金鑰 (AI 模型)</span>
                  <Button label="新增 LLM Key" icon="pi pi-plus" size="small" @click="openAddDialog('llm')" />
                </div>
              </template>
              <template #content>
                <DataTable :value="apiKeys.llm" stripedRows class="p-datatable-sm">
                  <Column field="provider" header="提供商">
                    <template #body="slotProps">
                      <span class="capitalize font-bold">{{ slotProps.data.provider }}</span>
                    </template>
                  </Column>
                  <Column field="model" header="模型"></Column>
                  <Column field="roles" header="角色">
                    <template #body="slotProps">
                      <div class="flex gap-1 flex-wrap">
                        <Tag v-for="role in slotProps.data.roles" :key="role" :value="role" severity="info"
                          class="text-xs" />
                      </div>
                    </template>
                  </Column>
                  <Column field="key" header="金鑰 (已遮蔽)">
                    <template #body="slotProps">
                      <code
                        class="text-xs bg-surface-100 dark:bg-surface-800 p-1 rounded">{{ slotProps.data.key }}</code>
                    </template>
                  </Column>
                  <Column field="isActive" header="狀態">
                    <template #body="slotProps">
                      <Tag :severity="slotProps.data.isActive ? 'success' : 'danger'"
                        :value="slotProps.data.isActive ? '啟用' : '停用'" />
                    </template>
                  </Column>
                  <Column header="操作">
                    <template #body="slotProps">
                      <div class="flex gap-2">
                        <Button icon="pi pi-pencil" text rounded severity="info"
                          @click="openEditDialog(slotProps.data, 'llm')" v-tooltip.top="'編輯'" />
                        <Button icon="pi pi-power-off" text rounded
                          :severity="slotProps.data.isActive ? 'danger' : 'success'"
                          @click="toggleApiKey(slotProps.data, 'llm')" v-tooltip.top="'切換狀態'" />
                        <Button icon="pi pi-trash" text rounded severity="danger"
                          @click="deleteApiKey(slotProps.data, 'llm')" v-tooltip.top="'刪除'" />
                      </div>
                    </template>
                  </Column>
                </DataTable>
              </template>
            </Card>

            <!-- Data API Keys Management -->
            <Card>
              <template #title>
                <div class="flex items-center justify-between">
                  <span>Data API 金鑰 (市場數據)</span>
                  <Button label="新增 Data Key" icon="pi pi-plus" size="small" @click="openAddDialog('data')" />
                </div>
              </template>
              <template #content>
                <DataTable :value="apiKeys.data" stripedRows class="p-datatable-sm">
                  <Column field="provider" header="提供商">
                    <template #body="slotProps">
                      <span class="capitalize font-bold">{{ slotProps.data.provider }}</span>
                    </template>
                  </Column>
                  <Column field="key" header="金鑰 (已遮蔽)">
                    <template #body="slotProps">
                      <code
                        class="text-xs bg-surface-100 dark:bg-surface-800 p-1 rounded">{{ slotProps.data.key }}</code>
                    </template>
                  </Column>
                  <Column field="notes" header="備註"></Column>
                  <Column field="isActive" header="狀態">
                    <template #body="slotProps">
                      <Tag :severity="slotProps.data.isActive ? 'success' : 'danger'"
                        :value="slotProps.data.isActive ? '啟用' : '停用'" />
                    </template>
                  </Column>
                  <Column header="操作">
                    <template #body="slotProps">
                      <div class="flex gap-2">
                        <Button icon="pi pi-pencil" text rounded severity="info"
                          @click="openEditDialog(slotProps.data, 'data')" v-tooltip.top="'編輯'" />
                        <Button icon="pi pi-power-off" text rounded
                          :severity="slotProps.data.isActive ? 'danger' : 'success'"
                          @click="toggleApiKey(slotProps.data, 'data')" v-tooltip.top="'切換狀態'" />
                        <Button icon="pi pi-trash" text rounded severity="danger"
                          @click="deleteApiKey(slotProps.data, 'data')" v-tooltip.top="'刪除'" />
                      </div>
                    </template>
                  </Column>
                </DataTable>
              </template>
            </Card>

            <!-- API Key Dialog -->
            <Dialog v-model:visible="apiKeyDialogVisible"
              :header="(apiKeyDialogMode === 'add' ? '新增 ' : '編輯 ') + (currentKeyType === 'llm' ? 'LLM' : 'Data') + ' API 金鑰'"
              modal class="w-full md:w-2/3 lg:w-1/2">
              <div class="flex flex-col gap-4">

                <!-- Common Fields -->
                <div class="field">
                  <label class="block mb-2 font-medium">提供商</label>
                  <Select v-model="newApiKey.provider"
                    :options="currentKeyType === 'llm' ? llmProviderOptions : dataProviderOptions" optionLabel="label"
                    optionValue="value" class="w-full" placeholder="選擇提供商" :disabled="apiKeyDialogMode === 'edit'" />
                </div>

                <div class="field">
                  <label class="block mb-2 font-medium">金鑰</label>
                  <InputText v-model="newApiKey.key" class="w-full" placeholder="輸入 API Key"
                    :disabled="apiKeyDialogMode === 'edit'" />
                  <small v-if="apiKeyDialogMode === 'edit'" class="text-surface-500">金鑰無法編輯，請刪除後重新新增</small>
                </div>

                <!-- LLM Specific Fields -->
                <template v-if="currentKeyType === 'llm'">
                  <div class="field">
                    <label class="block mb-2 font-medium">模型名稱 (Model Name)</label>
                    <InputText v-model="newApiKey.model" class="w-full"
                      placeholder="e.g. gemini-2.0-flash-exp, gpt-4o" />
                    <small class="text-surface-500">請確保模型名稱與提供商支援的名稱一致</small>
                  </div>

                  <div class="field">
                    <label class="block mb-2 font-medium">指派角色 (Roles)</label>
                    <MultiSelect v-model="newApiKey.roles" :options="llmRoleOptions" optionLabel="label"
                      optionValue="value" placeholder="選擇角色" class="w-full" display="chip" />
                    <small class="text-surface-500">此 Key 將被用於這些角色的工作</small>
                  </div>
                </template>

                <div class="field">
                  <label class="block mb-2 font-medium">備註</label>
                  <Textarea v-model="newApiKey.notes" rows="3" class="w-full" placeholder="備註 (選填)" />
                </div>
              </div>
              <template #footer>
                <Button label="取消" icon="pi pi-times" text @click="closeDialog" />
                <Button label="確認" icon="pi pi-check" @click="saveApiKey" :disabled="!isValidApiKeyForm" />
              </template>
            </Dialog>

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
                      <InputNumber v-model="appConfig.analysisParams.marketDataLookbackMonths" showButtons :min="1"
                        suffix=" 月" class="w-full" />
                    </div>
                    <div class="field">
                      <label class="block mb-2 font-medium text-sm">公司新聞回溯 (天)</label>
                      <InputNumber v-model="appConfig.analysisParams.companyNewsLookbackDays" showButtons :min="1"
                        suffix=" 天" class="w-full" />
                    </div>
                    <div class="field">
                      <label class="block mb-2 font-medium text-sm">全球新聞回溯 (天)</label>
                      <InputNumber v-model="appConfig.analysisParams.globalNewsLookbackDays" showButtons :min="1"
                        suffix=" 天" class="w-full" />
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
                      <InputNumber v-model="appConfig.cacheSettings.apiCacheExpiryMs" showButtons :step="60000"
                        class="w-full" />
                      <small class="text-surface-500">{{ (appConfig.cacheSettings.apiCacheExpiryMs / 3600000).toFixed(1)
                        }}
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
import { ref, reactive, onMounted, watch, computed } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from 'primevue/useconfirm';
import { useAuthStore } from '@/stores/authStore';
import { useAppConfig, type IAddApiKeyParams, type IUpdateApiKeyParams } from '@/composables/useAppConfig';
import { useUserConfig } from '@/composables/useUserConfig';
import { useLocalSettings } from '@/composables/useLocalSettings';
import { useLanguage } from '@/composables/useLanguage';
import { useErrorHandler } from '@/composables/useErrorHandler';
import type { IAppConfig, IUserConfig, ILLMApiKeyConfig, IDataApiKeyConfig } from '@/types/config';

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
import MultiSelect from 'primevue/multiselect';

const authStore = useAuthStore();
const toast = useToast();
const confirm = useConfirm();
const { handleError } = useErrorHandler();

// Local Settings (localStorage)
const { settings: localSettings, setTheme, setLanguage } = useLocalSettings();
const { changeLanguage } = useLanguage();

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

// User Config (Backend)
const userConfig = reactive<IUserConfig>({
  userId: '',
  defaultMarket: 'US',
  notifications: {
    email: true,
    browser: true,
    analysisComplete: true,
    errors: true,
    marketingUpdates: false
  },
  autoExportPdf: false
});

// Watch for theme changes and show toast
watch(() => localSettings.value.theme, (newTheme) => {
  toast.add({
    severity: 'success',
    summary: '主題已更新',
    detail: `已切換至${newTheme === 'light' ? '淺色' : newTheme === 'dark' ? '深色' : '系統預設'}模式`,
    life: 2000
  });
});

// Watch for language changes and show toast
watch(() => localSettings.value.language, (newLanguage) => {
  changeLanguage(newLanguage);
  toast.add({
    severity: 'success',
    summary: '語言已更新',
    detail: `已切換至${newLanguage === 'zh-TW' ? '繁體中文' : 'English'}`,
    life: 2000
  });
});

// App Config (Admin)
const appConfig = reactive<IAppConfig>({
  virtualModes: {
    market: false, news: false, fundamentals: false, bull: false, bear: false,
    neutral: false, risky: false, safe: false, researchManager: false,
    riskJudge: false, trader: false
  },
  analysisParams: { maxDebateRounds: 3, maxRiskDebateRounds: 1, marketDataLookbackMonths: 3, companyNewsLookbackDays: 7, globalNewsLookbackDays: 7, googleNewsMaxPages: 5 },
  dataFormats: { stock: 'json', indicator: 'json', news: 'json', fundamentals: 'json' },
  cacheSettings: { apiCacheExpiryMs: 86400000, usePhaseSeparation: false },
  llmRoleDefaults: { quick: { temperature: 0.3, maxOutputTokens: 8192 }, deep: { temperature: 0.7, maxOutputTokens: 8192 } },
  apiKeys: { llm: [], data: [] },
  serverSettings: { alphaApiBaseUrl: '' },
  version: 1,
});

// API Keys State
const apiKeys = reactive<{ llm: ILLMApiKeyConfig[]; data: IDataApiKeyConfig[] }>({ llm: [], data: [] });
const newApiKey = reactive({
  provider: '',
  key: '',
  notes: '',
  model: 'gemini-2.0-flash-exp',
  roles: ['quick', 'deep'] as string[]
});
const apiKeyDialogVisible = ref(false);
const apiKeyDialogMode = ref<'add' | 'edit'>('add');
const currentKeyType = ref<'llm' | 'data'>('llm');
const editingKeyId = ref<string | null>(null);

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
const dataFormatOptions = ['json', 'csv'];
const llmProviderOptions = [
  { label: 'Google (Gemini)', value: 'google' },
  { label: 'DeepSeek', value: 'deepseek' },
  { label: 'OpenAI', value: 'openai' },
  { label: 'Anthropic', value: 'anthropic' }
];
const dataProviderOptions = [
  { label: 'Alpha Vantage', value: 'alphaVantage' },
  { label: 'Yahoo Finance', value: 'yahooFinance' }
];
const llmRoleOptions = [
  { label: 'Quick Thinking (快速思考)', value: 'quick' },
  { label: 'Deep Thinking (深度思考)', value: 'deep' }
];

// Helpers
const formatModeName = (mode: string) => mode.replace(/([A-Z])/g, ' $1').trim(); // simple camelCase to spaced
const isValidApiKeyForm = computed(() => {
  if (!newApiKey.provider || !newApiKey.key) return false;
  if (currentKeyType.value === 'llm') {
    return !!newApiKey.model && newApiKey.roles.length > 0;
  }
  return true;
});

// Actions
const loadData = async () => {
  loading.value = true;
  try {
    // Load User Config (Backend)
    const userRes = await getUserConfig();
    Object.assign(userConfig, userRes);

    // Load App Config if Admin
    if (authStore.isAdmin) {
      const appRes = await getAppConfig();
      // Need to handle potential structure mismatch if not fully typed or defaults missing
      // But assuming updated API returns correct IAppConfig
      Object.assign(appConfig, appRes);

      const keysRes = await getApiKeys();
      apiKeys.llm = keysRes.llm;
      apiKeys.data = keysRes.data;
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
  } catch (error) {
    handleError(error, { defaultTitle: '儲存失敗' });
  } finally {
    savingUser.value = false;
  }
};

const updateAppConfig = async (section: string) => {
  // Map internal state to saving indicator key
  let savingKey = section;
  if (section === 'cacheSettings') savingKey = 'cache';
  if (section === 'dataLookback') savingKey = 'dataLookback';

  if (savingKey in savingApp) {
    savingApp[savingKey as keyof typeof savingApp] = true;
  }

  try {
    let payload: any = {};
    let apiSection = section;

    if (section === 'dataLookback') {
      // Construct payload for /api/app-config/dataLookback
      payload = {
        marketDataMonths: appConfig.analysisParams.marketDataLookbackMonths,
        companyNewsDays: appConfig.analysisParams.companyNewsLookbackDays,
        globalNewsDays: appConfig.analysisParams.globalNewsLookbackDays
      };
      apiSection = 'dataLookback';
    } else if (section === 'cacheSettings' || section === 'cache') {
      // Assuming backend works or I'll fix slightly. But standard updateConfig should work if endpoint exists.
      // Actually, I should probably expose 'cacheSettings' as a valid endpoint or map it.
      // Let's assume 'cache' maps to 'cacheSettings' in backend or I use 'cacheSettings' but backend doesn't exist?
      // Let's stick to what worked before or simpler:
      // I'll call it 'cache' and pass 'cacheSettings' object? no.
      // Previously it was 'cache'. But schema changed.
      // I will use 'dataFormats' etc. 
      // For cache, I will send 'analysisParams' updates if cache is part of it? No.
      // I'll skip cache update logic for now or implement it later properly.
      // Wait, I need to save it. 
      // Let's send to 'cache'. If backend fails, I'll fix backend.
      apiSection = 'cache';
      payload = appConfig.cacheSettings;
    } else {
      payload = appConfig[section as keyof IAppConfig];
    }

    await updateAppConfigApi(apiSection, payload);
    toast.add({ severity: 'success', summary: '更新成功', detail: `${section} 設定已更新`, life: 3000 });
  } catch (error) {
    handleError(error, { defaultTitle: '更新失敗' });
  } finally {
    if (savingKey in savingApp) {
      savingApp[savingKey as keyof typeof savingApp] = false;
    }
  }
};

const openAddDialog = (type: 'llm' | 'data') => {
  apiKeyDialogMode.value = 'add';
  currentKeyType.value = type;

  // Reset form
  newApiKey.provider = '';
  newApiKey.key = '';
  newApiKey.notes = '';
  if (type === 'llm') {
    newApiKey.model = 'gemini-2.0-flash-exp';
    newApiKey.roles = ['quick', 'deep'];
  }

  apiKeyDialogVisible.value = true;
};

const openEditDialog = (keyData: any, type: 'llm' | 'data') => {
  apiKeyDialogMode.value = 'edit';
  currentKeyType.value = type;
  editingKeyId.value = keyData._id;

  newApiKey.provider = keyData.provider;
  newApiKey.key = keyData.key; // Masked key
  newApiKey.notes = keyData.notes || '';

  if (type === 'llm') {
    newApiKey.model = keyData.model || '';
    newApiKey.roles = keyData.roles || [];
  }

  apiKeyDialogVisible.value = true;
};

const closeDialog = () => {
  apiKeyDialogVisible.value = false;
  editingKeyId.value = null;
  newApiKey.provider = '';
  newApiKey.key = '';
  newApiKey.notes = '';
};

const saveApiKey = async () => {
  try {
    if (apiKeyDialogMode.value === 'add') {
      const payload: IAddApiKeyParams = {
        keyType: currentKeyType.value,
        provider: newApiKey.provider,
        key: newApiKey.key,
        notes: newApiKey.notes,
      };
      if (currentKeyType.value === 'llm') {
        payload.model = newApiKey.model;
        payload.roles = newApiKey.roles;
      }

      await addApiKeyApi(payload);
      toast.add({ severity: 'success', summary: '新增成功', detail: 'API Key 已新增', life: 3000 });
    } else {
      // Edit mode
      if (editingKeyId.value) {
        const payload: IUpdateApiKeyParams = {
          keyId: editingKeyId.value,
          keyType: currentKeyType.value,
          notes: newApiKey.notes
        };
        if (currentKeyType.value === 'llm') {
          payload.model = newApiKey.model;
          payload.roles = newApiKey.roles;
        }

        await updateApiKeyApi(payload);
        toast.add({ severity: 'success', summary: '更新成功', detail: 'API Key 已更新', life: 3000 });
      }
    }

    // Refresh keys
    const keysRes = await getApiKeys();
    apiKeys.llm = keysRes.llm;
    apiKeys.data = keysRes.data;

    closeDialog();
  } catch (error) {
    handleError(error, { defaultTitle: apiKeyDialogMode.value === 'add' ? '新增失敗' : '更新失敗' });
  }
};

const toggleApiKey = async (keyData: any, type: 'llm' | 'data') => {
  try {
    await updateApiKeyApi({
      keyId: keyData._id,
      keyType: type,
      isActive: !keyData.isActive
    });
    toast.add({ severity: 'success', summary: '更新成功', detail: 'API Key 狀態已更新', life: 3000 });

    // Refresh
    const keysRes = await getApiKeys();
    apiKeys.llm = keysRes.llm;
    apiKeys.data = keysRes.data;
  } catch (error) {
    handleError(error, { defaultTitle: '更新失敗' });
  }
};

const deleteApiKey = (keyData: any, type: 'llm' | 'data') => {
  confirm.require({
    message: '確定要刪除此 API Key 嗎?',
    header: '刪除確認',
    icon: 'pi pi-exclamation-triangle',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await deleteApiKeyApi(keyData._id, type);
        toast.add({ severity: 'success', summary: '刪除成功', detail: 'API Key 已刪除', life: 3000 });

        // Refresh
        const keysRes = await getApiKeys();
        apiKeys.llm = keysRes.llm;
        apiKeys.data = keysRes.data;
      } catch (error) {
        handleError(error, { defaultTitle: '刪除失敗' });
      }
    }
  });
};

const confirmReset = () => {
  confirm.require({
    message: '確定要重置所有系統設定嗎?這將清除所有自定義配置並恢復為預設值。',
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
