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

### 錯誤處理

所有設定組件都使用標準化的錯誤處理：

-   `useErrorHandler` - 統一錯誤處理
-   `useToast` - 自定義 Toast 通知

相關文檔:

-   [API Key 管理](./api-key-management.md)
-   [配置 API](../../server/docs/api/config.md)
-   [錯誤處理標準](../guides/coding-standards.md#錯誤處理)

## 版本歷史

| 版本 | 日期       | 說明                      | 作者 |
| ---- | ---------- | ------------------------- | ---- |
| 2.0  | 2025-12-09 | 重構為 AdminPage Tab 結構 | -    |
| 1.0  | 2025-12-09 | 初始版本                  | -    |
