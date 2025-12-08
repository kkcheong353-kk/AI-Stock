# 工作流程系統

## 概述

Trading Agent 的工作流程系統是分析引擎的核心,負責定義、生成和執行股票分析的完整流程。系統採用步驟化設計,每個分析請求包含多個按順序執行的步驟,並透過 SSE 推送即時更新。

## 工作流程架構

### 核心組件

工作流程系統由 4 個核心模組組成:

```
services/workflow/
├── generators.ts      # 工作流程生成
├── executors.ts       # 工作流程執行
├── managers.ts        # 狀態管理與 SSE 推送
└── helpers.ts         # 輔助函式
```

### 工作流程結構

```typescript
export interface WorkflowStep {
    id: string; // 步驟唯一 ID
    label: string; // 步驟顯示名稱
    description: string; // 步驟描述
    analysisType: string; // 分析類型 (用於快取查詢)
    params: {
        llmModel?: "quick" | "deep"; // 使用的 LLM 模型
        round?: number; // 辯論回合數 (用於多輪辯論)
    };
    status?: "idle" | "processing" | "completed" | "failed";
    handler: (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>;
    report?: AnalysisResult; // 執行結果
    updatedAt?: Date;
}
```

## 工作流程生成

### 標準工作流程

系統根據市場類型生成標準的 8 階段工作流程:

```mermaid
graph TD
    A[1. Market Analysis] --> B[2. News Analysis]
    B --> C[3. Fundamentals]
    C --> D[4. Bull/Bear Debate]
    D --> E[5. Research Manager]
    E --> F[6. Trader Decision]
    F --> G[7. Risk Analysis Debate]
    G --> H[8. Risk Judge]
```

### 生成邏輯

```typescript
// server/src/services/workflow/generators.ts

export async function generateWorkflow(marketType: string): Promise<WorkflowStep[]> {
    const steps: WorkflowStep[] = [];

    // 階段 1: 市場分析
    steps.push({
        id: "market",
        label: "Market Analysis",
        description: "Analyzing market data and trends",
        analysisType: "market",
        params: { llmModel: "quick" },
        handler: analyzeMarket,
    });

    // 階段 2: 新聞分析
    steps.push({
        id: "news",
        label: "News Analysis",
        description: "Analyzing latest news and sentiment",
        analysisType: "news",
        params: { llmModel: "quick" },
        handler: analyzeNews,
    });

    // 階段 3: 基本面分析
    steps.push({
        id: "fundamentals",
        label: "Fundamentals",
        description: "Analyzing financial statements",
        analysisType: "fundamentals",
        params: { llmModel: "quick" },
        handler: analyzeFundamentals,
    });

    // 階段 4: 多空辯論 (多回合)
    const maxDebateRounds = await getConfigValue<number>("MAX_DEBATE_ROUNDS");
    for (let round = 1; round <= maxDebateRounds; round++) {
        steps.push({
            id: `bull_round_${round}`,
            label: `Bull Analysis Round ${round}`,
            description: `Generating bullish arguments (Round ${round})`,
            analysisType: "bull",
            params: { round, llmModel: "quick" },
            handler: analyzeBull,
        });
        steps.push({
            id: `bear_round_${round}`,
            label: `Bear Analysis Round ${round}`,
            description: `Generating bearish arguments (Round ${round})`,
            analysisType: "bear",
            params: { round, llmModel: "quick" },
            handler: analyzeBear,
        });
    }

    // 階段 5: 研究經理綜合分析
    steps.push({
        id: "research_manager",
        label: "Research Manager",
        description: "Synthesizing research",
        analysisType: "research_manager",
        params: { llmModel: "deep" },
        handler: researchManager,
    });

    // 階段 6: 交易員決策
    steps.push({
        id: "trader",
        label: "Trader Decision",
        description: "Making trading decisions",
        analysisType: "trader",
        params: { llmModel: "deep" },
        handler: trader,
    });

    // 階段 7: 風險分析辯論 (多回合)
    const maxRiskDebateRounds = await getConfigValue<number>("MAX_RISK_DEBATE_ROUNDS");
    for (let round = 1; round <= maxRiskDebateRounds; round++) {
        steps.push({
            id: `risky_round_${round}`,
            label: `Risky Analyst Round ${round}`,
            description: `High risk perspective (Round ${round})`,
            analysisType: "risky",
            params: { round, llmModel: "quick" },
            handler: analyzeRisky,
        });
        steps.push({
            id: `safe_round_${round}`,
            label: `Safe Analyst Round ${round}`,
            description: `Low risk perspective (Round ${round})`,
            analysisType: "safe",
            params: { round, llmModel: "quick" },
            handler: analyzeSafe,
        });
        steps.push({
            id: `neutral_round_${round}`,
            label: `Neutral Analyst Round ${round}`,
            description: `Balanced perspective (Round ${round})`,
            analysisType: "neutral",
            params: { round, llmModel: "quick" },
            handler: analyzeNeutral,
        });
    }

    // 階段 8: 風險評審最終決策
    steps.push({
        id: "risk_judge",
        label: "Risk Judge",
        description: "Final risk assessment",
        analysisType: "risk_judge",
        params: { llmModel: "deep" },
        handler: riskJudge,
    });

    return steps.map((step) => ({
        ...step,
        status: "idle",
        updatedAt: undefined,
        report: undefined,
    }));
}
```

### 動態配置

工作流程的辯論回合數可透過 AppConfig 動態調整:

```typescript
// 預設配置
MAX_DEBATE_ROUNDS: 2; // 多空辯論 2 回合 (共 4 個步驟)
MAX_RISK_DEBATE_ROUNDS: 1; // 風險辯論 1 回合 (共 3 個步驟)

// 總步驟數 = 3 (基礎分析) + 4 (多空辯論) + 2 (綜合決策) + 3 (風險辯論) + 1 (風險評審) = 13
```

## 工作流程執行

### 執行流程

```typescript
// server/src/services/workflow/executors.ts

export async function processAnalysis(requestId: string, ticker: string, analysisTime: Date, marketContext: MarketContext, workflow: WorkflowStep[]): Promise<void> {
    const startTime = Date.now();
    const tokenTracker = new TokenTracker();

    try {
        // 1. 建立 LLM 實例
        const quickThinkingData = await createQuickThinkingLLM();
        const deepThinkingData = await createDeepThinkingLLM();

        // 2. 初始化上下文
        const context: AnalysisContext = {
            ticker,
            analysisTime,
            market: marketContext,
            requestId,
            tokenTracker,
            workflow,
            llm: {
                quick: quickThinkingData.llm,
                deep: deepThinkingData.llm,
            },
        };

        // 3. 依序執行每個步驟
        for (const step of workflow) {
            // 更新步驟狀態為 processing
            await updateAnalysisRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "processing",
                duration: Date.now() - startTime,
                tokenUsage: tokenTracker.get(),
            });

            // 執行步驟 (支援 API Key 失敗重試)
            const report = await executeStepWithRetry(context, step);

            // 更新步驟狀態為 completed
            await updateAnalysisRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "completed",
                report: report,
                duration: Date.now() - startTime,
                tokenUsage: tokenTracker.get(),
            });

            // 儲存報告到記憶體,供後續步驟使用
            step.report = report;
        }

        // 4. 完成分析
        await updateAnalysisRequestStatus(requestId, {
            eventType: "finish",
            tokenUsage: tokenTracker.get(),
            duration: Date.now() - startTime,
        });
    } catch (error) {
        // 錯誤處理
        await updateAnalysisRequestStatus(requestId, {
            eventType: "error",
            error: (error as Error).message,
            duration: Date.now() - startTime,
            tokenUsage: tokenTracker.get(),
        });
    }
}
```

### API Key 失敗重試

當 LLM API Key 失敗時,系統會自動切換到下一個可用的 Key:

```typescript
async function executeStepWithRetry(context: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> {
    const MAX_RETRIES = await ApiKeyManager.getKeyCount("llm", "quick");
    let retryCount = 0;

    while (true) {
        try {
            // 執行步驟
            return await step.handler(context, step);
        } catch (error: any) {
            const isKeyError = error.message.includes("API key not valid") || error.message.includes("429 Too Many Requests") || error.message.includes("Quota exceeded");

            if (isKeyError && retryCount < MAX_RETRIES) {
                retryCount++;

                // 標記當前 Key 為無效
                await ApiKeyManager.reportInvalidKey("llm", currentKeyId);

                // 取得新的 API Key
                const newQuickData = await createQuickThinkingLLM();
                const newDeepData = await createDeepThinkingLLM();

                // 更新上下文
                context.llm.quick = newQuickData.llm;
                context.llm.deep = newDeepData.llm;

                // 重試
                continue;
            }

            // 無法重試,拋出錯誤
            throw error;
        }
    }
}
```

## 狀態管理與 SSE 推送

### 狀態更新

```typescript
// server/src/services/workflow/managers.ts

export async function updateAnalysisRequestStatus(requestId: string, update: StatusUpdate): Promise<void> {
    // 1. 更新 MongoDB
    const request = await AnalysisRequest.findOne({ requestId });

    if (update.stepId) {
        // 更新特定步驟
        const step = request.workflow.find((s) => s.id === update.stepId);
        if (step) {
            step.status = update.stepStatus;
            if (update.report) {
                step.reportId = update.report._id;
            }
            step.updatedAt = new Date();
        }
    }

    if (update.eventType === "finish") {
        request.status = "completed";
        request.progress = 100;
    }

    if (update.tokenUsage) {
        request.tokenUsage = update.tokenUsage;
    }

    if (update.duration) {
        request.duration = update.duration;
    }

    await request.save();

    // 2. 發送 SSE 事件
    statusEmitter.emit("status", {
        requestId,
        userId: request.userId.toString(),
        ...update,
    });
}
```

### SSE 事件類型

| 事件類型      | 說明         | 資料                 |
| ------------- | ------------ | -------------------- |
| `step_update` | 步驟狀態更新 | stepId, stepStatus   |
| `report`      | 步驟報告完成 | stepId, report       |
| `progress`    | 進度更新     | progress (0-100)     |
| `finish`      | 分析完成     | tokenUsage, duration |
| `error`       | 分析失敗     | error                |

## 分析上下文

每個步驟都會接收完整的分析上下文:

```typescript
export interface AnalysisContext {
    ticker: string; // 股票代碼
    analysisTime: Date; // 分析時間
    market: MarketContext; // 市場上下文
    requestId: string; // 請求 ID
    tokenTracker: TokenTracker; // Token 追蹤器
    workflow: WorkflowStep[]; // 完整工作流程 (可存取其他步驟的報告)
    llm: {
        quick: ChatOpenAI; // Quick LLM 實例
        deep: ChatOpenAI; // Deep LLM 實例
    };
}
```

### 存取其他步驟的報告

步驟可以透過 `context.workflow` 存取之前步驟的報告:

```typescript
// 在 trader 步驟中存取 research_manager 的報告
export async function trader(context: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> {
    // 取得 research_manager 的報告
    const researchStep = context.workflow.find((s) => s.id === "research_manager");
    const researchReport = researchStep?.report;

    // 使用報告內容進行分析
    const prompt = `
        Based on the research manager's analysis:
        ${researchReport?.content}
        
        Make a trading decision...
    `;

    // ...
}
```

## 輔助函式

### 取得辯論歷史

```typescript
// server/src/services/workflow/helpers.ts

export function getDebateHistory(workflow: WorkflowStep[], analysisType: "bull" | "bear", currentRound: number): string[] {
    return workflow.filter((step) => step.analysisType === analysisType && step.params.round! < currentRound && step.report).map((step) => step.report!.content);
}
```

### 取得最新報告內容

```typescript
export function getLatestReportContent(workflow: WorkflowStep[], analysisType: string): string | undefined {
    const step = workflow.filter((s) => s.analysisType === analysisType && s.report).sort((a, b) => (b.params.round || 0) - (a.params.round || 0))[0];

    return step?.report?.content;
}
```

## 配置選項

```bash
# 辯論回合數
MAX_DEBATE_ROUNDS=2           # 多空辯論回合數
MAX_RISK_DEBATE_ROUNDS=1      # 風險辯論回合數
```

## 相關文檔

-   [分析引擎](../features/analysis-engine.md) - 分析引擎功能說明
-   [實時更新](../features/realtime-updates.md) - SSE 實時更新機制
-   [資料模型](./data-models.md) - AnalysisRequest 和 AnalysisReport 模型
-   [後端架構概覽](./overview.md) - 整體架構說明

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
