# Trading Agent - Client Architecture

## 架構概述

這是一個使用 Vue 3 + TypeScript + Vite 構建的現代化前端應用,採用模組化架構設計,實現動態工作流程渲染和實時狀態同步。

## 核心架構原則

-   **模組化設計**: 組件、composables、utilities 分離
-   **完全動態**: 零硬編碼分析類型,基於數據驅動
-   **類型安全**: 完整的 TypeScript 類型覆蓋
-   **組合式 API**: 使用 Vue 3 Composition API
-   **實時同步**: SSE 初始狀態同步 + 增量更新

## 目錄結構

```
client/src/
├── App.vue                    # 主應用組件
├── main.ts                    # 應用入口 (Vue Router + Pinia + i18n + PrimeVue 配置)
├── assets/
│   └── global.css             # 全局樣式 (Tailwind + prose)
├── components/                # 可重用組件
│   ├── analysis/              # 分析相關組件 (7個)
│   ├── charts/                # 圖表組件 (4個)
│   ├── nav/                   # 導航組件 (1個)
│   ├── tables/                # 表格組件 (2個)
│   └── ui/                    # UI 組件 (5個)
├── composables/               # 組合式函數 (14個)
│   ├── useAnalysis.ts         # 分析 API 調用
│   ├── useAppConfig.ts        # 應用配置管理
│   ├── useAuth.ts             # 認證邏輯
│   ├── useChart.ts            # 圖表邏輯
│   ├── useConfirmDialog.ts    # 確認對話框
│   ├── useErrorHandler.ts     # 錯誤處理
│   ├── useLanguage.ts         # 語言管理 (localStorage + i18n)
│   ├── useLocalSettings.ts    # 本地設定管理 (theme + language)
│   ├── useStockValidation.ts  # 股票代碼驗證
│   ├── useTheme.ts            # 主題管理 (localStorage)
│   ├── useToast.ts            # Toast 通知
│   ├── useUserConfig.ts       # 用戶配置管理 (後端 API)
│   ├── useUserRequestsStream.ts # 使用者請求串流 (SSE)
│   └── useWorkflow.ts         # 工作流程狀態 + SSE 邏輯
├── config/
│   └── api.ts                 # API 端點配置
├── constants/
│   └── stepColors.ts          # 步驟類型顏色映射
├── locales/                   # 國際化 (i18n)
│   ├── index.ts               # i18n 配置
│   ├── zh-TW.ts               # 繁體中文翻譯
│   └── en.ts                  # 英文翻譯
├── router/
│   └── index.ts               # Vue Router 配置
├── services/                  # API 服務層 (目前為空,預留)
├── stores/                    # Pinia 狀態管理
│   ├── index.ts               # Store 統一導出
│   ├── authStore.ts           # 認證狀態
│   └── historyStore.ts        # 歷史記錄狀態
├── types/                     # TypeScript 類型定義
│   ├── index.ts               # 統一導出
│   ├── auth.ts                # 認證相關類型
│   ├── components.d.ts        # 組件類型聲明 (自動生成)
│   ├── config.ts              # 配置相關類型
│   ├── event-source-polyfill.d.ts # SSE polyfill 類型
│   └── workflow.ts            # 工作流程類型
├── utils/                     # 工具函數
│   ├── analysisDisplayHelpers.ts # 分析顯示輔助函數
│   ├── axiosInstance.ts       # Axios 實例配置
│   ├── formatters.ts          # 格式化工具
│   ├── markdown.ts            # Markdown 處理
│   └── pdfExport.ts           # PDF 導出功能
└── views/                     # 頁面組件
    ├── AnalysisPage.vue       # 分析主頁
    ├── AnalysisDetailPage.vue # 分析詳情頁
    ├── HistoryPage.vue        # 歷史記錄頁
    ├── LoginPage.vue          # 登入頁
    ├── RegisterPage.vue       # 註冊頁
    ├── ForgotPasswordPage.vue # 忘記密碼頁
    ├── ResetPasswordPage.vue  # 重置密碼頁
    ├── VerifyEmailPage.vue    # 郵箱驗證頁
    ├── ProfilePage.vue        # 個人資料頁
    └── SettingsPage.vue       # 設定頁
```

## 詳細說明

### 📁 views/ - 頁面組件

應用的主要頁面組件,使用 Vue Router 進行路由管理。

**認證相關頁面**:

-   `LoginPage.vue` - 用戶登入
-   `RegisterPage.vue` - 用戶註冊
-   `ForgotPasswordPage.vue` - 忘記密碼
-   `ResetPasswordPage.vue` - 重置密碼
-   `VerifyEmailPage.vue` - 郵箱驗證

**功能頁面**:

-   `AnalysisPage.vue` - 分析主頁 (輸入表單 + 實時結果)
-   `AnalysisDetailPage.vue` - 分析詳情頁 (完整報告 + PDF 導出)
-   `HistoryPage.vue` - 歷史記錄頁 (分析歷史列表)
-   `ProfilePage.vue` - 個人資料頁 (用戶信息管理)
-   `SettingsPage.vue` - 設定頁 (應用配置 + 用戶配置)

---

### 📁 router/ - 路由系統

使用 Vue Router 4 進行路由管理。

**路由守衛**:

-   檢查認證狀態 (`meta.requiresAuth`)
-   未登入用戶重定向到登入頁
-   已登入用戶訪問登入頁重定向到主頁

---

### 📁 stores/ - 狀態管理

使用 Pinia 進行全局狀態管理。

#### authStore.ts

**職責**:

-   管理用戶認證狀態
-   存儲 JWT Token
-   提供登入/登出/註冊方法

#### historyStore.ts

**職責**:

-   管理分析歷史記錄
-   提供歷史記錄的 CRUD 操作
-   快取歷史數據

---

### 📁 locales/ - 國際化

使用 Vue I18n 實現多語言支持。

**支持語言**:

-   繁體中文 (`zh-TW.ts`) - 默認語言
-   英文 (`en.ts`)

---

### 📁 config/ - 配置管理

#### api.ts

集中管理所有 API 端點配置。

---

### 📁 composables/ - 組合式函數

#### useAuth.ts

**職責**: 認證邏輯封裝

#### useWorkflow.ts

**職責**: 工作流程狀態管理 + SSE 連接

**SSE 事件處理**:

```typescript
switch (data.type) {
    case "initial":
        workflow.value = data.workflow;
        analysisMetaInfo.totalTokenUsage = data.tokenUsage;
        break;
    case "update":
        const step = workflow.value.find((s) => s.id === data.stepUpdate.stepId);
        if (step) {
            step.status = data.stepUpdate.stepStatus;
            step.report = data.stepUpdate.report;
        }
        break;
    case "error":
        analysisMetaInfo.error = data.error;
        break;
}
```

#### useLocalSettings.ts

**職責**: 本地設定管理 (localStorage)

**功能**:

-   管理 `theme` 和 `language` 設定
-   使用**單例模式**確保全應用共享同一實例
-   自動儲存到 localStorage
-   提供 reactive 狀態

**關鍵特性**:

```typescript
// 單例模式: 全域共享的 settings ref
const settings = ref<ILocalSettings>(loadSettings());

// 自動儲存到 localStorage
watch(
    settings,
    (newSettings) => {
        saveSettings(newSettings);
    },
    { deep: true }
);
```

#### useTheme.ts

**職責**: 主題管理

**功能**:

-   從 `useLocalSettings` 讀取主題設定
-   監聽主題變化並套用到 DOM
-   支援 `light` / `dark` / `system` 模式
-   系統模式自動跟隨作業系統設定

**關鍵實作**:

```typescript
const { settings } = useLocalSettings();
const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");

const isDark = computed(() => {
    if (settings.value.theme === "dark") return true;
    if (settings.value.theme === "light") return false;
    return prefersDark.value; // system mode
});

watch(
    isDark,
    (dark) => {
        applyTheme(dark); // 套用到 DOM
    },
    { immediate: true }
);
```

#### useLanguage.ts

**職責**: 語言管理

**功能**:

-   從 `useLocalSettings` 讀取語言設定
-   同步語言設定到 vue-i18n
-   監聽語言變化並自動更新 UI

**關鍵實作**:

```typescript
const { settings, setLanguage } = useLocalSettings();
const i18n = useI18n();

watch(
    () => settings.value.language,
    (newLanguage) => {
        i18n.locale.value = newLanguage;
    },
    { immediate: true }
);
```

#### useAppConfig.ts

**職責**: 應用配置管理 (後端 API - Admin Only)

**功能**:

-   管理虛擬模式、分析參數、數據格式等
-   **API Key 管理**:
    -   LLM Keys - 支援多 Provider (Google, DeepSeek, OpenAI, Anthropic)
    -   Data Keys - 市場數據供應商 (Alpha Vantage, Yahoo Finance)
    -   提供新增、編輯、刪除、啟用/停用 API Key 功能
-   只有管理員可以修改

#### useUserConfig.ts

**職責**: 用戶配置管理 (後端 API)

**功能**:

-   管理需要跨設備同步的設定
-   `defaultMarket`, `autoExportPdf`, `notifications`

#### useErrorHandler.ts

**職責**: 全局錯誤處理

#### useToast.ts

**職責**: Toast 通知封裝

#### useChart.ts

**職責**: 圖表數據處理和配置

**功能**:

-   解析股價數據 (CSV 格式)
-   解析技術指標數據 (MACD, RSI, ATR, 均線, 布林帶等)
-   生成圖表配置選項
-   數據時間排序 (確保圖表從左到右顯示從舊到新)

**提供的圖表**:

-   `chartSeries` - 主圖 (K 線 + 均線 + 布林帶)
-   `rsiSeries` - RSI 指標
-   `atrSeries` - ATR 指標
-   `macdSeries` - MACD 指標 (MACD 線 + 信號線 + 柱狀圖)

**關鍵實作**:

```typescript
// 數據排序確保正確的時間順序
data.sort((a, b) => a.x - b.x);
```

#### useConfirmDialog.ts

**職責**: 確認對話框封裝

---

### 📁 types/ - 類型定義

#### workflow.ts

```typescript
export interface WorkflowStep {
    id: string;
    label: string;
    status: "idle" | "processing" | "completed" | "failed";
    description?: string;
    analysisType: string;
    params?: {
        modelType?: string;
        round?: number;
    };
    report?: AnalysisResult;
    reportId?: string;
    updatedAt?: Date;
}
```

#### auth.ts

```typescript
export interface User {
    id: string;
    username: string;
    email: string;
    role: "admin" | "user";
}
```

#### config.ts

```typescript
// Local Settings (localStorage)
export interface ILocalSettings {
    theme: "light" | "dark" | "system";
    language: "zh-TW" | "en-US";
}

// User Config (Backend API)
export interface IUserConfig {
    userId: string;
    defaultMarket: string;
    notifications: {
        email: boolean;
        browser: boolean;
        analysisComplete: boolean;
        errors: boolean;
    };
    autoExportPdf: boolean;
}

// App Config (Backend API - Admin Only)
export interface IAppConfig {
    virtualModes: {
        market: boolean;
        news: boolean;
        fundamentals: boolean;
        bull: boolean;
        bear: boolean;
        neutral: boolean;
        risky: boolean;
        safe: boolean;
        researchManager: boolean;
        riskJudge: boolean;
        trader: boolean;
    };
    analysisParams: {
        maxDebateRounds: number;
        maxRiskDebateRounds: number;
        marketDataLookbackMonths: number;
        companyNewsLookbackDays: number;
        globalNewsLookbackDays: number;
        googleNewsMaxPages: number;
    };
    dataFormats: {
        stock: string;
        indicator: string;
        news: string;
        fundamentals: string;
    };
    cacheSettings: {
        apiCacheExpiryMs: number;
        usePhaseSeparation: boolean;
    };
    llmRoleDefaults: {
        quick: { temperature: number; maxOutputTokens: number };
        deep: { temperature: number; maxOutputTokens: number };
    };
    apiKeys: {
        llm: ILLMApiKeyConfig[];
        data: IDataApiKeyConfig[];
    };
    serverSettings: {
        alphaApiBaseUrl: string;
    };
    version: number;
}

// LLM API Key Configuration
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

// Data API Key Configuration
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

---

### 📁 utils/ - 工具函數

#### axiosInstance.ts

配置 Axios 實例,包含自動添加 JWT Token 和錯誤處理

#### pdfExport.ts

PDF 導出功能,使用 jsPDF + html2canvas

#### analysisDisplayHelpers.ts

分析顯示輔助函數

#### formatters.ts

```typescript
export function formatDuration(ms: number): string;
export function formatNumber(num: number): string;
```

#### markdown.ts

```typescript
export function normalizeMarkdown(content: string): string;
```

---

### 📁 components/ - Vue 組件

#### components/analysis/

分析相關組件 (7 個):

-   `AnalysisForm.vue` - 輸入表單
-   `WorkflowProgress.vue` - 進度條 + 步驟列表
-   `StepReport.vue` - 單個步驟報告
-   `ReportList.vue` - 動態報告列表
-   `SummaryCard.vue` - Token 使用摘要
-   `AnalysisActions.vue` - 分析操作按鈕
-   `AnalysisMetaInfo.vue` - 分析元信息顯示

#### components/charts/

圖表組件 (3 個):

-   `StockChart.vue` - 股價圖表
-   `RSIChart.vue` - RSI 指標圖表
-   `ATRChart.vue` - ATR 指標圖表

#### components/nav/

導航組件 (1 個):

-   `AppNavbar.vue` - 應用導航欄

#### components/tables/

表格組件 (2 個):

-   `DynamicJsonTable.vue` - JSON 數據表格
-   `NewsDataTable.vue` - 新聞數據表格

#### components/ui/

UI 組件 (5 個):

-   `LoadingSpinner.vue` - 載入動畫
-   `ErrorMessage.vue` - 錯誤訊息顯示
-   `ConfirmDialog.vue` - 確認對話框
-   `PageHeader.vue` - 頁面標題
-   `EmptyState.vue` - 空狀態提示

---

## 技術棧

-   **框架**: Vue 3 (Composition API)
-   **語言**: TypeScript
-   **構建工具**: Vite 7
-   **路由**: Vue Router 4
-   **狀態管理**: Pinia
-   **國際化**: Vue I18n
-   **UI 庫**: PrimeVue v4 (Aura theme)
-   **樣式**: Tailwind CSS v4
-   **圖表**: ApexCharts (vue3-apexcharts)
-   **Markdown**: vue-markdown-render
-   **HTTP 客戶端**: Axios
-   **PDF 導出**: jsPDF + html2canvas
-   **實時通信**: Server-Sent Events (EventSource Polyfill)

## 數據流

### 分析流程

```
User Input (AnalysisForm)
    ↓
handleAnalyze()
    ↓
useAnalysis.startAnalysis() → POST /api/analysis/analyze
    ↓
Receive { requestId, workflow }
    ↓
useWorkflow.connectSSE(requestId) → GET /api/analysis/status/:requestId
    ↓
SSE Events:
  - initial: 完整狀態 (workflow + reports)
  - update: 增量更新 (stepUpdate)
  - error: 錯誤通知
    ↓
Dynamic Rendering:
  - WorkflowProgress (進度)
  - ReportList → StepReport (動態報告)
  - SummaryCard (統計)
```

### 認證流程

```
User Input (LoginPage)
    ↓
useAuth.login() → POST /api/auth/login
    ↓
Receive { token, user }
    ↓
authStore.setAuth(token, user)
    ↓
router.push('/analysis')
    ↓
Router Guard checks authStore.isAuthenticated
```

## 關鍵特性

### 1. 完全動態渲染

-   ✅ 無硬編碼分析類型
-   ✅ 基於 `analysisType` 動態識別
-   ✅ 動態組件選擇 (NewsDataTable vs DynamicJsonTable)

### 2. SSE 初始狀態同步

-   ✅ 支持中途連接
-   ✅ 支持重新連接
-   ✅ 完整狀態恢復

### 3. 認證系統

-   ✅ JWT Token 認證
-   ✅ 路由守衛保護
-   ✅ 自動 Token 刷新

### 4. 國際化支持

-   ✅ 繁體中文 / 英文
-   ✅ 動態語言切換
-   ✅ 完整 UI 翻譯

### 5. 模組化架構

-   ✅ 50+ 獨立文件
-   ✅ 單一職責原則
-   ✅ 易於測試和維護

### 6. 類型安全

-   ✅ 完整 TypeScript 覆蓋
-   ✅ 編譯時類型檢查
-   ✅ IDE 智能提示

## 設定系統架構

### 兩層設定架構

應用採用**分離式設定架構**,將設定分為兩個獨立層級:

#### 1. 本地設定 (localStorage)

**儲存位置**: 瀏覽器 localStorage  
**管理**: `useLocalSettings` (單例模式)  
**內容**: 純用戶端 UI 偏好

-   `theme`: 主題模式 (light / dark / system)
-   `language`: 語言設定 (zh-TW / en-US)

**特性**:

-   ✅ 立即生效,無需 API 請求
-   ✅ 自動儲存到 localStorage
-   ✅ 單例模式確保全應用共享同一狀態
-   ✅ 不跨設備同步 (這是預期行為)

#### 2. 後端設定 (Backend API)

**儲存位置**: MongoDB 資料庫  
**管理**: `useUserConfig` / `useAppConfig`  
**內容**: 需要跨設備同步的設定

**用戶設定** (`useUserConfig`):

-   `defaultMarket`: 預設市場
-   `autoExportPdf`: 自動匯出 PDF
-   `notifications`: 通知設定 (email, browser, analysisComplete, errors)

**應用設定** (`useAppConfig` - Admin Only):

-   `virtualModes`: 虛擬模式開關
-   `analysisParams`: 分析參數
-   `dataFormats`: 數據格式
-   `dataLookback`: 數據回溯設定
-   `cache`: 快取設定

**特性**:

-   ✅ 跨設備同步
-   ✅ 需要點擊儲存按鈕
-   ✅ 支援錯誤處理和重試

### 設定流程

#### 主題切換流程

```
User selects theme in SettingsPage
    ↓
v-model binds to localSettings.theme
    ↓
useLocalSettings watch triggers
    ↓
Save to localStorage
    ↓
useTheme watch triggers
    ↓
Apply to DOM (add/remove 'dark' class)
    ↓
Toast notification
```

#### 語言切換流程

```
User selects language in SettingsPage
    ↓
v-model binds to localSettings.language
    ↓
useLocalSettings watch triggers
    ↓
Save to localStorage
    ↓
useLanguage watch triggers
    ↓
Update i18n.locale
    ↓
UI text updates immediately
    ↓
Toast notification
```

#### 後端設定流程

```
User modifies settings in SettingsPage
    ↓
Click "儲存個人設定" button
    ↓
useUserConfig.updateConfig() → PUT /api/user-config
    ↓
Backend saves to MongoDB
    ↓
Success toast notification
```

### 為什麼分離設定?

1. **效能**: theme/language 立即可用,無需等待 API
2. **減少伺服器負擔**: UI 偏好不需要每次都從後端獲取
3. **更好的 UX**: 主題和語言切換立即生效
4. **符合最佳實踐**: UI 偏好通常儲存在用戶端
5. **職責分離**: 本地 UI vs 業務邏輯設定

## 開發設置

```bash
npm install
npm run dev      # 開發服務器 (http://localhost:5173)
npm run build    # 生產構建
npm run preview  # 預覽生產構建
```

## 擴展指南

### 添加新頁面

1. 在 `views/` 創建 `.vue` 文件
2. 在 `router/index.ts` 添加路由
3. 在導航欄添加連結

### 添加新組件

1. 在 `components/` 相應目錄創建 `.vue` 文件
2. 在父組件中導入使用

### 添加新 Composable

1. 在 `composables/` 創建 `.ts` 文件
2. 導出 `use*` 函數
3. 在組件中使用

### 添加新工具函數

1. 在 `utils/` 創建或更新 `.ts` 文件
2. 導出純函數
3. 在需要的地方導入

### 添加新分析類型支持

1. 在 `constants/stepColors.ts` 添加顏色映射
2. 如需特殊渲染,在 `StepReport.vue` 添加條件邏輯
3. 無需修改其他代碼 (完全動態)

## 性能優化

-   ✅ Vite 快速熱更新
-   ✅ 按需導入 PrimeVue 組件
-   ✅ TypeScript 編譯優化
-   ✅ 生產構建代碼分割
-   ✅ 路由懶加載

這個架構提供了高度的模組化、可維護性和可擴展性,完全基於數據驅動,適合複雜的實時分析應用開發。
