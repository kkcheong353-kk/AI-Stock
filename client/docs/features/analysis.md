# 前端分析功能

## 概述

前端分析功能包含分析表單、工作流程顯示、即時更新和報告查看等功能。

## 核心組件

### analysisStore

管理分析請求狀態和資料。

**方法**:

-   `startAnalysis(data)`: 開始新分析
-   `fetchRequests()`: 取得分析請求列表
-   `fetchRequestDetail(id)`: 取得單一請求詳情
-   `deleteRequest(id)`: 刪除請求
-   `reAnalyze(id)`: 重新分析

### AnalysisForm

分析表單組件,讓使用者輸入股票代碼、日期和市場類型。

### WorkflowProgress

顯示工作流程進度和各步驟狀態。

### StepReport

顯示單一步驟的分析報告。

## SSE 即時更新

使用 `useWorkflow` 和 `useUserRequestsStream` composables 接收即時更新。

相關文檔: [實時更新](./realtime-updates.md), [分析 API](../../server/docs/api/analysis.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
