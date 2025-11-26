# Trading Agent - Client Architecture

## 架構概述

這是一個使用 Vue 3 + TypeScript + Vite 構建的現代化前端應用，採用模組化架構設計，實現動態工作流程渲染和實時狀態同步。

## 核心架構原則

-   **模組化設計**：組件、composables、utilities 分離
-   **完全動態**：零硬編碼分析類型，基於數據驅動
-   **類型安全**：完整的 TypeScript 類型覆蓋
-   **組合式 API**：使用 Vue 3 Composition API
-   **實時同步**：SSE 初始狀態同步 + 增量更新

## 目錄結構

```
client/src/
├── App.vue                    # 主應用組件 (~75 lines)
├── main.ts                    # 應用入口 (PrimeVue v4 配置)
├── assets/
│   └── global.css             # 全局樣式 (Tailwind + prose)
├── types/
│   ├── index.ts               # 統一導出
│   └── workflow.ts            # WorkflowStep, AnalysisResult, GlobalInfo
├── composables/
│   ├── useWorkflow.ts         # 工作流程狀態 + SSE 邏輯
│   └── useAnalysis.ts         # API 調用
├── components/
│   ├── analysis/
│   │   ├── AnalysisForm.vue   # 輸入表單
│   │   ├── WorkflowProgress.vue # 進度條 + 步驟列表
│   │   ├── StepReport.vue     # 單個步驟報告
│   │   └── ReportList.vue     # 動態報告列表
│   ├── layout/
│   │   └── SummaryCard.vue    # Token 使用摘要
│   ├── charts/                # (待實現)
│   │   ├── StockChart.vue
│   │   ├── RSIChart.vue
│   │   └── ATRChart.vue
│   ├── DynamicJsonTable.vue   # JSON 數據表格
│   └── NewsDataTable.vue      # 新聞數據表格
├── utils/
│   ├── formatters.ts          # formatDuration, formatNumber
│   └── markdown.ts            # normalizeMarkdown
└── constants/
    └── stepColors.ts          # 步驟類型顏色映射
```

## 詳細說明

### 📁 types/ - 類型定義

```typescript
// workflow.ts
export interface WorkflowStep {
    id: string;
    label: string;
    status: "idle" | "processing" | "completed" | "failed";
    description?: string;
    analysisType: string; // 用於動態識別步驟類型
    params?: {
        modelType?: string;
        round?: number;
    };
    report?: AnalysisResult;
    updatedAt?: Date;
}

export interface AnalysisResult {
    content: string;
    metadata: AnalysisMetadata;
    rawData?: Record<string, any>;
}

export interface GlobalInfo {
    error: string | null;
    totalDuration: number | null;
    totalTokenUsage: TokenUsage | null;
}
```

### 📁 composables/ - 組合式函數

#### useWorkflow.ts

**職責**：

-   管理工作流程狀態 (`workflow`, `globalInfo`)
-   處理 SSE 連接和事件
-   提供計算屬性 (`completedSteps`, `progress`)

**SSE 事件處理**：

```typescript
switch (data.type) {
    case "initial":
        // 接收完整初始狀態（包含已完成的 reports）
        workflow.value = data.workflow;
        globalInfo.totalTokenUsage = data.tokenUsage;
        break;

    case "update":
        // 增量更新特定步驟
        const step = workflow.value.find((s) => s.id === data.stepUpdate.stepId);
        if (step) {
            step.status = data.stepUpdate.stepStatus;
            step.report = data.stepUpdate.report;
        }
        break;

    case "error":
        globalInfo.error = data.error;
        break;
}
```

#### useAnalysis.ts

**職責**：

-   封裝 API 調用邏輯
-   處理分析請求

### 📁 components/ - Vue 組件

#### AnalysisForm.vue

-   輸入表單（ticker, date, marketType）
-   表單驗證
-   發送 `analyze` 事件

#### WorkflowProgress.vue

-   顯示進度條
-   顯示步驟列表（狀態圖標 + 文字）
-   動態樣式（根據狀態）

#### StepReport.vue

**動態渲染**：

-   根據 `analysisType` 應用顏色樣式
-   Markdown 內容渲染
-   動態 rawData 渲染：
    -   `companyNews`/`globalNews` → `NewsDataTable`
    -   其他 → `DynamicJsonTable`

#### ReportList.vue

-   遍歷 `completedSteps`
-   動態渲染 `StepReport` 組件

#### SummaryCard.vue

-   顯示 Token 使用統計
-   顯示總處理時間

### 📁 utils/ - 工具函數

#### formatters.ts

```typescript
export function formatDuration(ms: number): string;
export function formatNumber(num: number): string;
```

#### markdown.ts

```typescript
export function normalizeMarkdown(content: string): string;
```

### 📁 constants/ - 常量配置

#### stepColors.ts

```typescript
export function getStepColorClass(analysisType: string): string {
    const colorMap: Record<string, string> = {
        market: "bg-blue-50 border-blue-400",
        news: "bg-green-50 border-green-400",
        // ... 其他映射
    };
    return colorMap[analysisType] || "bg-gray-50 border-gray-400";
}
```

## 樣式架構

### global.css

```css
@import "tailwindcss";

/* Prose styles (替代 @tailwindcss/typography) */
.prose {
    /* ... */
}
.prose h1 {
    /* ... */
}
/* ... */
```

### main.ts

```typescript
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura";
import "primeicons/primeicons.css";

app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            prefix: "p",
            darkModeSelector: false,
            cssLayer: false,
        },
    },
});
```

### App.vue

-   **無 `<style>` 區塊**
-   所有樣式來自全局配置

## 數據流

```
User Input (AnalysisForm)
    ↓
handleAnalyze()
    ↓
useAnalysis.startAnalysis() → POST /analyze
    ↓
Receive { requestId, workflow }
    ↓
useWorkflow.connectSSE(requestId) → GET /events/:requestId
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

## 技術棧

-   **框架**：Vue 3 (Composition API)
-   **語言**：TypeScript
-   **構建工具**：Vite 7
-   **UI 庫**：PrimeVue v4 (Aura theme)
-   **樣式**：Tailwind CSS v4
-   **圖表**：ApexCharts (vue3-apexcharts)
-   **Markdown**：vue-markdown-render
-   **實時通信**：Server-Sent Events (EventSource)

## 關鍵特性

### 1. 完全動態渲染

-   ✅ 無硬編碼分析類型
-   ✅ 基於 `analysisType` 動態識別
-   ✅ 動態組件選擇（NewsDataTable vs DynamicJsonTable）

### 2. SSE 初始狀態同步

-   ✅ 支持中途連接
-   ✅ 支持重新連接
-   ✅ 完整狀態恢復

### 3. 模組化架構

-   ✅ 10+ 獨立文件
-   ✅ 單一職責原則
-   ✅ 易於測試和維護

### 4. 類型安全

-   ✅ 完整 TypeScript 覆蓋
-   ✅ 編譯時類型檢查
-   ✅ IDE 智能提示

## 開發設置

```bash
npm install
npm run dev      # 開發服務器 (http://localhost:5173)
npm run build    # 生產構建
npm run preview  # 預覽生產構建
```

## 擴展指南

### 添加新組件

1. 在 `components/` 相應目錄創建 `.vue` 文件
2. 在 `App.vue` 或父組件中導入使用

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
2. 如需特殊渲染，在 `StepReport.vue` 添加條件邏輯
3. 無需修改其他代碼（完全動態）

## 性能優化

-   ✅ Vite 快速熱更新
-   ✅ 按需導入 PrimeVue 組件
-   ✅ TypeScript 編譯優化
-   ✅ 生產構建代碼分割

這個架構提供了高度的模組化、可維護性和可擴展性，完全基於數據驅動，適合複雜的實時分析應用開發。
