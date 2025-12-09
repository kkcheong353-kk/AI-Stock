<template>
  <div class="p-4 max-w-6xl mx-auto">
    <div class="mb-6 flex items-center justify-between">
      <h1 class="text-3xl font-bold text-surface-900 dark:text-surface-0">設定</h1>
    </div>

    <Card>
      <template #title>個人偏好設定</template>
      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Theme & Language -->
          <div class="space-y-4">
            <h3 class="text-lg font-semibold text-surface-700 dark:text-surface-200 border-b pb-2">介面外觀</h3>
            <div class="field">
              <label class="block mb-2 font-medium">主題模式</label>
              <Select v-model="localSettings.theme" :options="themeOptions" optionLabel="label" optionValue="value"
                class="w-full" />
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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue';
import { useToast } from 'primevue/usetoast';
import { useUserConfig } from '@/composables/useUserConfig';
import { useLocalSettings } from '@/composables/useLocalSettings';
import { useLanguage } from '@/composables/useLanguage';
import { useErrorHandler } from '@/composables/useErrorHandler';
import type { IUserConfig } from '@/types/config';

// Components
import Card from 'primevue/card';
import Select from 'primevue/select';
import ToggleSwitch from 'primevue/toggleswitch';
import Button from 'primevue/button';

const toast = useToast();
const { handleError } = useErrorHandler();

// Local Settings (localStorage)
const { settings: localSettings, setTheme, setLanguage } = useLocalSettings();
const { changeLanguage } = useLanguage();

// Composables
const {
  getConfig: getUserConfig,
  updateConfig: updateUserConfigApi
} = useUserConfig();

// State
const loading = ref(false);
const savingUser = ref(false);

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

// Actions
const loadData = async () => {
  loading.value = true;
  try {
    // Load User Config (Backend)
    const userRes = await getUserConfig();
    Object.assign(userConfig, userRes);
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

onMounted(() => {
  loadData();
});
</script>
