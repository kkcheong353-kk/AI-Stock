# 前端設定系統

## 概述

前端設定系統分為兩部分：

-   **管理員設定** (`/admin`) - 需要 Admin 權限，包含 7 個設定分頁
-   **使用者設定** - 個人化設定 (未來實作)

## 管理員設定頁面 (AdminPage)

### 路由結構

管理員設定頁面支援獨立的 Tab URL：

-   `/admin` - 自動轉導至 `/admin/stock`
-   `/admin/stock` - 股票管理
-   `/admin/market` - 市場設定
-   `/admin/llm-api` - LLM API 設定
-   `/admin/data-api` - Data API 設定
-   `/admin/virtual-modes` - 虛擬模式設定
-   `/admin/analysis-params` - 分析參數設定
-   `/admin/data-cache` - 數據與快取設定

### 核心組件

#### AdminPage.vue

主要容器組件，使用 PrimeVue `Tabs` 組件管理各個設定分頁。

**功能**:

-   Tab 與 URL 雙向同步
-   頁面刷新保持當前 Tab
-   支援直接訪問特定設定頁面

#### 設定組件

| 組件                         | 功能               | Composable          |
| ---------------------------- | ------------------ | ------------------- |
| `StockManagement.vue`        | 股票 CRUD 管理     | -                   |
| `MarketSettings.vue`         | 市場配置管理       | `useMarketSettings` |
| `LLMAPISettings.vue`         | LLM API 金鑰管理   | `useAppConfig`      |
| `DataAPISettings.vue`        | Data API 金鑰管理  | `useAppConfig`      |
| `VirtualModesSettings.vue`   | 虛擬模式開關       | `useAppConfig`      |
| `AnalysisParamsSettings.vue` | 分析參數設定       | `useAppConfig`      |
| `DataCacheSettings.vue`      | 數據格式與快取設定 | `useAppConfig`      |

### 動態市場配置

前端使用 `useMarketConfig` composable 動態獲取市場配置,取代硬編碼的市場列表。

**使用範例**:

```vue
<script setup lang="ts">
import { useMarketConfig } from "@/composables/useMarketConfig";

const { marketOptions, getMarketLabel, getMarketSeverity, getMarketValidation } = useMarketConfig();

// 市場選單 (動態)
// marketOptions.value = [{ label: "美股", value: "US" }, ...]

// 取得市場標籤
const label = getMarketLabel("US"); // "美股"

// 取得市場 UI 配置
const severity = getMarketSeverity("US"); // "success"

// 取得市場驗證規則
const validation = getMarketValidation("US");
// { pattern: /^[A-Z]{1,5}$/, message: "請輸入 1-5 個大寫英文字母", example: "AAPL" }
</script>
```

### Composables

#### useAppConfig

管理應用配置的 Composable，提供統一的 API 呼叫介面。

**方法**:

-   `fetchConfig()` - 取得完整配置
-   `fetchAPIKeys()` - 取得 API 金鑰列表
-   `addLLMKey(data)` - 新增 LLM 金鑰
-   `updateAPIKey(id, keyType, data)` - 更新 API 金鑰
-   `deleteAPIKey(id, keyType)` - 刪除 API 金鑰
-   `updateVirtualModes(data)` - 更新虛擬模式
-   `updateAnalysisParams(data)` - 更新分析參數
-   `updateDataFormats(data)` - 更新數據格式
-   `updateDataLookback(data)` - 更新數據回溯
-   `updateCacheSettings(data)` - 更新快取設定
-   `resetToDefaults()` - 重置為預設值

#### useMarketSettings

專門管理市場設定的 Composable。

**方法**:

-   `fetchMarkets()` - 取得市場列表
-   `updateMarkets(markets)` - 更新市場設定

#### useMarketConfig

提供動態市場配置的 Composable,取代硬編碼的市場列表。

**方法**:

-   `marketOptions` - 市場選單選項 (computed)
-   `getMarketLabel(code)` - 取得市場顯示名稱
-   `getMarketSeverity(code)` - 取得市場 UI severity
-   `getMarketValidation(code)` - 取得市場驗證規則
-   `fetchMarkets()` - 手動刷新市場配置

**資料來源**: `/api/markets` (需認證)

**快取**: 使用 Pinia `marketStore` 管理快取

### 錯誤處理

所有設定組件都使用標準化的錯誤處理：

-   `useErrorHandler` - 統一錯誤處理
-   `useToast` - 自定義 Toast 通知

相關文檔:

-   [API Key 管理](./api-key-management.md)
-   [配置 API](../../server/docs/api/config.md)
-   [錯誤處理標準](../guides/coding-standards.md#錯誤處理)

## 版本歷史

| 版本 | 日期       | 說明                              | 作者 |
| ---- | ---------- | --------------------------------- | ---- |
| 3.0  | 2025-12-09 | 新增 useMarketConfig 動態市場配置 | -    |
| 2.0  | 2025-12-09 | 重構為 AdminPage Tab 結構         | -    |
| 1.0  | 2025-12-09 | 初始版本                          | -    |
