# Analysis Components

分析功能相關的組件目錄，包含所有與股票分析、報告顯示和工作流程相關的 UI 組件。

## 組件列表

### AnalysisForm
分析參數輸入表單組件，用於收集用戶的分析請求參數。

### ReportList
報告列表顯示組件，展示分析過程中生成的各個報告。

### StepReport
單個分析步驟的報告顯示組件，詳細展示每個分析步驟的結果。

### SummaryCard
分析摘要卡片組件，顯示分析過程中的關鍵統計資訊。

**功能特點：**
- Token 使用量統計（輸入/輸出/總計）
- 分析持續時間顯示
- 響應式網格佈局
- 彩色統計卡片設計

**Props：**
- `tokenUsage`: Token 使用統計物件
- `duration`: 分析持續時間（可選）

### WorkflowProgress
工作流程進度顯示組件，實時展示分析流程的執行狀態。

## 使用方式

```typescript
import { SummaryCard, AnalysisForm, WorkflowProgress } from '@/components/analysis'
```

## 設計原則

- **功能專一**：每個組件專注於特定的分析功能
- **數據驅動**：組件通過 props 接收數據，保持無狀態
- **一致性**：統一的樣式和交互模式
- **可重用**：組件可在不同頁面和場景中重用