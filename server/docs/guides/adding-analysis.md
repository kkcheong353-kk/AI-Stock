# 新增分析類型

## 概述

本指南說明如何新增自訂的分析步驟類型到工作流程中。

## 步驟

### 1. 建立分析 Handler

在 `server/src/services/analysis/` 建立新的分析檔案:

```typescript
// server/src/services/analysis/custom.ts

import { AnalysisContext, WorkflowStep, AnalysisResult } from "@/types";

export async function analyzeCustom(context: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> {
    const { ticker, analysisTime, market, llm, tokenTracker } = context;

    // 1. 取得資料
    const data = await getCustomData(ticker, analysisTime, market);

    // 2. 建立 Prompt
    const prompt = `
        Analyze ${ticker} using custom method.
        Data: ${JSON.stringify(data)}
    `;

    // 3. 呼叫 LLM
    const llmInstance = step.params.llmModel === "deep" ? llm.deep : llm.quick;
    const response = await llmInstance.invoke(prompt);

    // 4. 追蹤 Token 使用量
    tokenTracker.add({
        inputTokens: response.usage?.promptTokens || 0,
        outputTokens: response.usage?.completionTokens || 0,
    });

    // 5. 回傳結果
    return {
        content: response.content,
        proposal: extractProposal(response.content),
        riskLevel: extractRiskLevel(response.content),
        metadata: {
            duration: Date.now() - startTime,
            tokenUsage: tokenTracker.get(),
            finishReason: response.finishReason,
        },
    };
}
```

### 2. 註冊到工作流程生成器

修改 `server/src/services/workflow/generators.ts`:

```typescript
import { analyzeCustom } from "@/services/analysis/custom";

export async function generateWorkflow(marketType: string): Promise<WorkflowStep[]> {
    const steps: WorkflowStep[] = [];

    // ... 其他步驟 ...

    // 新增自訂步驟
    steps.push({
        id: "custom",
        label: "Custom Analysis",
        description: "Custom analysis description",
        analysisType: "custom",
        params: { llmModel: "quick" },
        handler: analyzeCustom,
    });

    return steps;
}
```

### 3. 更新 Handler Mapping

在 `generators.ts` 的 `handlers` 物件中加入新的 handler:

```typescript
const handlers: Record<string, (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>> = {
    market: analyzeMarket,
    news: analyzeNews,
    // ... 其他 handlers ...
    custom: analyzeCustom, // 新增
};
```

### 4. 測試

啟動分析並檢查新步驟是否正常執行:

```bash
curl -X POST http://localhost:3000/api/analysis/analyze \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ticker": "AAPL",
    "date": "2024-01-15T14:30:00Z",
    "marketType": "US"
  }'
```

## 最佳實踐

1. **快取支援**: 使用 `getCachedReport()` 檢查是否有快取的報告
2. **錯誤處理**: 使用 try-catch 處理錯誤
3. **Token 追蹤**: 確實追蹤 Token 使用量
4. **Prompt 設計**: 設計清晰的 Prompt,包含足夠的上下文

## 相關文檔

-   [分析引擎](../features/analysis-engine.md)
-   [工作流程系統](../architecture/workflow-system.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
