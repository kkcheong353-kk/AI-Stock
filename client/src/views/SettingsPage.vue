<template>
  <div class="p-4 max-w-4xl mx-auto">
    <Card>
      <template #title>
        <h1 class="text-2xl font-bold text-primary">應用設定</h1>
      </template>

      <template #content>
        <div class="space-y-6">
          <!-- Theme Settings -->
          <div class="border-b pb-6">
            <h3 class="text-lg font-semibold mb-4">主題設定</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col">
                <label class="mb-2 font-medium">主題模式</label>
                <Select v-model="settings.theme" :options="themeOptions" optionLabel="label" optionValue="value" />
              </div>
              <div class="flex flex-col">
                <label class="mb-2 font-medium">語言</label>
                <Select v-model="settings.language" :options="languageOptions" optionLabel="label" optionValue="value" />
              </div>
            </div>
          </div>

          <!-- Analysis Settings -->
          <div class="border-b pb-6">
            <h3 class="text-lg font-semibold mb-4">分析設定</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col">
                <label class="mb-2 font-medium">預設市場</label>
                <Select v-model="settings.defaultMarket" :options="marketOptions" optionLabel="label" optionValue="value" />
              </div>
              <div class="flex flex-col">
                <label class="mb-2 font-medium">自動匯出</label>
                <ToggleSwitch v-model="settings.autoExport" />
              </div>
            </div>
          </div>

          <!-- Notification Settings -->
          <div class="border-b pb-6">
            <h3 class="text-lg font-semibold mb-4">通知設定</h3>
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <label class="font-medium">分析完成通知</label>
                <ToggleSwitch v-model="settings.notifications.analysisComplete" />
              </div>
              <div class="flex items-center justify-between">
                <label class="font-medium">錯誤通知</label>
                <ToggleSwitch v-model="settings.notifications.errors" />
              </div>
              <div class="flex items-center justify-between">
                <label class="font-medium">系統更新通知</label>
                <ToggleSwitch v-model="settings.notifications.updates" />
              </div>
            </div>
          </div>

          <!-- Data Settings -->
          <div>
            <h3 class="text-lg font-semibold mb-4">數據設定</h3>
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <label class="font-medium">保留歷史記錄 (天)</label>
                <InputNumber v-model="settings.dataRetention" :min="1" :max="365" suffix=" 天" />
              </div>
              <div class="flex items-center justify-between">
                <label class="font-medium">快取數據</label>
                <ToggleSwitch v-model="settings.enableCache" />
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-3 mt-8">
          <Button label="重置為預設" severity="secondary" @click="resetSettings" />
          <Button label="儲存設定" @click="saveSettings" />
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import Card from 'primevue/card'
import Select from 'primevue/select'
import ToggleSwitch from 'primevue/toggleswitch'
import InputNumber from 'primevue/inputnumber'
import Button from 'primevue/button'

interface AppSettings {
  theme: string
  language: string
  defaultMarket: string
  autoExport: boolean
  notifications: {
    analysisComplete: boolean
    errors: boolean
    updates: boolean
  }
  dataRetention: number
  enableCache: boolean
}

const settings = reactive<AppSettings>({
  theme: 'light',
  language: 'zh-TW',
  defaultMarket: 'US',
  autoExport: false,
  notifications: {
    analysisComplete: true,
    errors: true,
    updates: false
  },
  dataRetention: 30,
  enableCache: true
})

const themeOptions = [
  { label: '淺色主題', value: 'light' },
  { label: '深色主題', value: 'dark' },
  { label: '自動', value: 'auto' }
]

const languageOptions = [
  { label: '繁體中文', value: 'zh-TW' },
  { label: 'English', value: 'en-US' }
]

const marketOptions = [
  { label: '美股', value: 'US' },
  { label: '港股', value: 'HK' },
  { label: '台股', value: 'TW' }
]

function resetSettings() {
  Object.assign(settings, {
    theme: 'light',
    language: 'zh-TW',
    defaultMarket: 'US',
    autoExport: false,
    notifications: {
      analysisComplete: true,
      errors: true,
      updates: false
    },
    dataRetention: 30,
    enableCache: true
  })
}

function saveSettings() {
  // TODO: Save settings to localStorage or API
  console.log('Saving settings:', settings)
  // Show success message
}
</script>