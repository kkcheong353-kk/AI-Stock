# API Key 管理 (前端)

## 功能概述

前端提供了完整的 API Key 管理介面，讓管理員可以輕鬆管理多個 AI 模型供應商和數據供應商的 API Keys。

## 使用位置

**設定頁面**: [`client/src/views/SettingsPage.vue`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/views/SettingsPage.vue)

只有管理員 (Admin) 可以看到和使用 API Key 管理功能。

## 功能特性

### 1. LLM API Keys 管理

**顯示資訊**:

-   Provider (供應商)
-   Model (模型名稱)
-   Roles (角色: Quick/Deep)
-   Status (狀態: 啟用/停用)
-   Usage (使用次數)
-   Error Count (錯誤次數)

**操作**:

-   ➕ 新增 Key
-   ✏️ 編輯 Key
-   🔄 啟用/停用
-   🗑️ 刪除 Key

### 2. Data API Keys 管理

**顯示資訊**:

-   Provider (供應商)
-   Status (狀態)
-   Usage (使用次數)

**操作**:

-   ➕ 新增 Key
-   ✏️ 編輯 Key
-   🔄 啟用/停用
-   🗑️ 刪除 Key

## 使用方式

### 新增 LLM API Key

1. 點擊 "新增 LLM Key" 按鈕
2. 選擇 Provider (Google/DeepSeek/OpenAI/Anthropic)
3. 輸入 API Key
4. 選擇 Model (如 gemini-2.0-flash-exp)
5. 選擇 Roles (Quick/Deep，可多選)
6. 輸入備註 (可選)
7. 點擊 "儲存"

### 新增 Data API Key

1. 點擊 "新增 Data Key" 按鈕
2. 選擇 Provider (Alpha Vantage/Yahoo Finance)
3. 輸入 API Key
4. 輸入備註 (可選)
5. 點擊 "儲存"

### 編輯 API Key

1. 點擊 Key 列表中的 "編輯" 按鈕
2. 修改 Model、Roles 或備註
3. 點擊 "儲存"

**注意**: 出於安全考量，無法直接修改 API Key 本身。如需更換 Key，請刪除舊的並新增新的。

### 啟用/停用 Key

點擊 Key 列表中的切換開關即可啟用或停用該 Key。

### 刪除 Key

1. 點擊 Key 列表中的 "刪除" 按鈕
2. 確認刪除操作

## 組件結構

### SettingsPage.vue

**主要狀態**:

```typescript
const apiKeys = reactive<{
    llm: ILLMApiKeyConfig[];
    data: IDataApiKeyConfig[];
}>({ llm: [], data: [] });

const newApiKey = reactive({
    provider: "",
    key: "",
    notes: "",
    model: "gemini-2.0-flash-exp",
    roles: ["quick", "deep"] as string[],
});
```

**主要方法**:

```typescript
// 打開新增對話框
const openAddDialog = (type: 'llm' | 'data') => { ... }

// 打開編輯對話框
const openEditDialog = (keyData: any, type: 'llm' | 'data') => { ... }

// 儲存 API Key
const saveApiKey = async () => { ... }

// 切換啟用狀態
const toggleApiKey = async (keyData: any, type: 'llm' | 'data') => { ... }

// 刪除 API Key
const deleteApiKey = (keyData: any, type: 'llm' | 'data') => { ... }
```

## Composable

### useAppConfig

**位置**: [`client/src/composables/useAppConfig.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/composables/useAppConfig.ts)

**提供的方法**:

```typescript
const {
    getConfig, // 獲取應用配置
    updateConfig, // 更新配置
    getApiKeys, // 獲取 API Keys
    addApiKey, // 新增 API Key
    updateApiKey, // 更新 API Key
    deleteApiKey, // 刪除 API Key
    resetConfig, // 重置配置
} = useAppConfig();
```

**使用範例**:

```typescript
// 獲取 API Keys
const keys = await getApiKeys();
// 返回: { llm: [...], data: [...] }

// 新增 LLM Key
await addApiKey({
    keyType: "llm",
    provider: "google",
    key: "your-api-key",
    model: "gemini-2.0-flash-exp",
    roles: ["quick", "deep"],
    notes: "Production key",
});

// 更新 Key
await updateApiKey({
    keyId: "...",
    keyType: "llm",
    model: "gemini-2.5-flash-lite",
    roles: ["quick"],
});

// 刪除 Key
await deleteApiKey(keyId, "llm");
```

## 類型定義

### ILLMApiKeyConfig

```typescript
export interface ILLMApiKeyConfig {
    _id?: string;
    key: string;
    provider: "google" | "deepseek" | "openai" | "anthropic";
    model: string;
    llmConfig?: {
        temperature?: number;
        maxOutputTokens?: number;
    };
    roles: ("quick" | "deep")[];
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number;
    notes?: string;
}
```

### IDataApiKeyConfig

```typescript
export interface IDataApiKeyConfig {
    _id?: string;
    key: string;
    provider: "alphaVantage" | "yahooFinance";
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number;
    notes?: string;
}
```

## UI 組件

### API Key 表格

使用 PrimeVue 的 `DataTable` 組件顯示 Key 列表：

```vue
<DataTable :value="apiKeys.llm" class="w-full">
  <Column field="provider" header="Provider" />
  <Column field="model" header="Model" />
  <Column field="roles" header="Roles">
    <template #body="{ data }">
      <Tag v-for="role in data.roles" :key="role" 
           :value="role" severity="info" class="mr-1" />
    </template>
  </Column>
  <Column field="isActive" header="Status">
    <template #body="{ data }">
      <ToggleSwitch v-model="data.isActive" 
                    @change="toggleApiKey(data, 'llm')" />
    </template>
  </Column>
  <Column header="Actions">
    <template #body="{ data }">
      <Button icon="pi pi-pencil" text 
              @click="openEditDialog(data, 'llm')" />
      <Button icon="pi pi-trash" text severity="danger" 
              @click="deleteApiKey(data, 'llm')" />
    </template>
  </Column>
</DataTable>
```

### 新增/編輯對話框

使用 PrimeVue 的 `Dialog` 組件：

```vue
<Dialog v-model:visible="apiKeyDialogVisible" :header="apiKeyDialogMode === 'add' ? '新增 API Key' : '編輯 API Key'" modal>
  <div class="space-y-4">
    <!-- Provider 選擇 -->
    <Select v-model="newApiKey.provider" 
            :options="llmProviderOptions"
            optionLabel="label" optionValue="value"
            placeholder="選擇 Provider" />
    
    <!-- API Key 輸入 -->
    <InputText v-model="newApiKey.key" 
               placeholder="輸入 API Key" />
    
    <!-- Model 輸入 (LLM only) -->
    <InputText v-if="currentKeyType === 'llm'"
               v-model="newApiKey.model" 
               placeholder="模型名稱" />
    
    <!-- Roles 多選 (LLM only) -->
    <MultiSelect v-if="currentKeyType === 'llm'"
                 v-model="newApiKey.roles"
                 :options="llmRoleOptions"
                 optionLabel="label" optionValue="value"
                 placeholder="選擇角色" />
    
    <!-- 備註 -->
    <Textarea v-model="newApiKey.notes" 
              placeholder="備註 (可選)" />
  </div>
  
  <template #footer>
    <Button label="取消" text @click="closeDialog" />
    <Button label="儲存" @click="saveApiKey" 
            :disabled="!isValidApiKeyForm" />
  </template>
</Dialog>
```

## 驗證邏輯

```typescript
const isValidApiKeyForm = computed(() => {
    if (!newApiKey.provider || !newApiKey.key) return false;

    if (currentKeyType.value === "llm") {
        return !!newApiKey.model && newApiKey.roles.length > 0;
    }

    return true;
});
```

## 錯誤處理

使用 `useErrorHandler` composable 處理錯誤：

```typescript
import { useErrorHandler } from "@/composables/useErrorHandler";

const { handleError } = useErrorHandler();

try {
    await addApiKey(payload);
    toast.add({
        severity: "success",
        summary: "新增成功",
        detail: "API Key 已新增",
    });
} catch (error) {
    handleError(error, { defaultTitle: "新增失敗" });
}
```

## 安全考量

### Key 遮蔽

前端顯示的 API Key 會被遮蔽：

```typescript
const maskedKey = key.length > 10 ? `${key.substring(0, 4)}...${key.substring(key.length - 4)}` : "***";
```

### 權限檢查

```typescript
// 只有管理員可以看到 API Key 管理區塊
<div v-if="authStore.isAdmin">
  <!-- API Key 管理 UI -->
</div>
```

## 最佳實踐

1. ✅ **即時反饋**: 所有操作都會顯示 Toast 通知
2. ✅ **確認對話框**: 刪除操作需要確認
3. ✅ **表單驗證**: 提交前驗證必填欄位
4. ✅ **錯誤處理**: 統一的錯誤處理機制
5. ✅ **載入狀態**: 顯示載入動畫避免重複提交

## 相關文檔

-   [API Key 管理功能 (後端)](../../../server/docs/features/api-key-management.md)
-   [useAppConfig Composable](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/composables/useAppConfig.ts)
-   [SettingsPage Component](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/views/SettingsPage.vue)
-   [Config Types](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/types/config.ts)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
