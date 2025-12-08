# 分析引擎

## 概述

Trading Agent 的分析引擎是系統的核心,負責執行股票分析工作流程。引擎採用多階段分析策略,結合市場數據、新聞情緒、基本面分析和多輪辯論機制,最終產生交易建議和風險評估。

## 核心架構

### 工作流程系統

分析引擎基於工作流程 (Workflow) 系統設計,每個分析請求包含多個步驟 (Steps),按順序執行。

**工作流程結構**:

```typescript
// server/src/types/index.ts

export interface WorkflowStep {
    id: string; // 步驟 ID
    label: string; // 步驟標籤
    description: string; // 步驟描述
    analysisType: string; // 分析類型
    params: {
        llmModel?: "quick" | "deep"; // LLM 模型類型
        round?: number; // 辯論回合數
    };
    status?: "idle" | "processing" | "completed" | "failed";
    handler: (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>;
    report?: AnalysisResult; // 分析結果
    updatedAt?: Date; // 更新時間
}
```

### 分析步驟類型

系統支援以下分析類型:

| 分析類型           | 說明                            | LLM 模型 |
| ------------------ | ------------------------------- | -------- |
| `market`           | 市場數據分析 (技術指標、K 線圖) | Quick    |
| `news`             | 新聞情緒分析                    | Quick    |
| `fundamentals`     | 基本面分析 (財報、營收)         | Quick    |
| `bull`             | 多方辯論 (看漲觀點)             | Quick    |
| `bear`             | 空方辯論 (看跌觀點)             | Quick    |
| `research_manager` | 研究經理綜合分析                | Deep     |
| `trader`           | 交易員決策                      | Deep     |
| `risky`            | 高風險分析師                    | Quick    |
| `safe`             | 低風險分析師                    | Quick    |
| `neutral`          | 中性風險分析師                  | Quick    |
| `risk_judge`       | 風險評審最終決策                | Deep     |

### 工作流程生成

系統根據市場類型自動生成工作流程:

```typescript
// server/src/services/workflow/generators.ts

export async function generateWorkflow(marketType: string): Promise<WorkflowStep[]> {
    const steps: WorkflowStep[] = [];

    // 1. 市場分析
    steps.push({
        id: "market",
        label: "Market Analysis",
        analysisType: "market",
        params: { llmModel: "quick" },
        handler: analyzeMarket,
    });

    // 2. 新聞分析
    steps.push({
        id: "news",
        label: "News Analysis",
        analysisType: "news",
        params: { llmModel: "quick" },
        handler: analyzeNews,
    });

    // 3. 基本面分析
    steps.push({
        id: "fundamentals",
        label: "Fundamentals",
        analysisType: "fundamentals",
        params: { llmModel: "quick" },
        handler: analyzeFundamentals,
    });

    // 4. 多空辯論 (多回合)
    const maxDebateRounds = await getConfigValue<number>("MAX_DEBATE_ROUNDS");
    for (let round = 1; round <= maxDebateRounds; round++) {
        steps.push({
            id: `bull_round_${round}`,
            label: `Bull Analysis Round ${round}`,
            analysisType: "bull",
            params: { round, llmModel: "quick" },
            handler: analyzeBull,
        });
        steps.push({
            id: `bear_round_${round}`,
            label: `Bear Analysis Round ${round}`,
            analysisType: "bear",
            params: { round, llmModel: "quick" },
            handler: analyzeBear,
        });
    }

    // 5. 研究經理
    steps.push({
        id: "research_manager",
        label: "Research Manager",
        analysisType: "research_manager",
        params: { llmModel: "deep" },
        handler: researchManager,
    });

    // 6. 交易員決策
    steps.push({
        id: "trader",
        label: "Trader Decision",
        analysisType: "trader",
        params: { llmModel: "deep" },
        handler: trader,
    });

    // 7. 風險分析辯論 (多回合)
    const maxRiskDebateRounds = await getConfigValue<number>("MAX_RISK_DEBATE_ROUNDS");
    for (let round = 1; round <= maxRiskDebateRounds; round++) {
        steps.push({
            id: `risky_round_${round}`,
            label: `Risky Analyst Round ${round}`,
            analysisType: "risky",
            params: { round, llmModel: "quick" },
            handler: analyzeRisky,
        });
        steps.push({
            id: `safe_round_${round}`,
            label: `Safe Analyst Round ${round}`,
            analysisType: "safe",
            params: { round, llmModel: "quick" },
            handler: analyzeSafe,
        });
        steps.push({
            id: `neutral_round_${round}`,
            label: `Neutral Analyst Round ${round}`,
            analysisType: "neutral",
            params: { round, llmModel: "quick" },
            handler: analyzeNeutral,
        });
    }

    // 8. 風險評審
    steps.push({
        id: "risk_judge",
        label: "Risk Judge",
        analysisType: "risk_judge",
        params: { llmModel: "deep" },
        handler: riskJudge,
    });

    return steps;
}
```

## 分析執行流程

### 1. 建立分析請求

使用者提交分析請求時,系統會:

1. 生成唯一的 `requestId`
2. 確定市場階段 (MarketPhase)
3. 生成工作流程
4. 儲存 `AnalysisRequest` 到 MongoDB
5. 在背景執行分析

```typescript
// server/src/controllers/analysisController.ts

export const startAnalysis = async (req: Request, res: Response) => {
    const { ticker, date, marketType } = req.body;
    const userId = req.user!.userId;

    // 生成 Request ID
    const requestId = generateRequestId();

    // 取得市場階段
    const marketPhase = getMarketPhase(marketType, new Date(date));

    // 生成工作流程
    const workflow = await generateWorkflow(marketType);

    // 建立分析請求
    const analysisRequest = new AnalysisRequest({
        requestId,
        userId,
        ticker,
        date: new Date(date),
        marketType,
        marketPhase,
        workflow,
        status: "pending",
    });

    await analysisRequest.save();

    // 在背景執行分析
    processAnalysis(requestId, ticker, new Date(date), marketContext, workflow).catch((error) => {
        console.error(`Background analysis failed for ${requestId}:`, error);
    });

    res.status(201).json({
        success: true,
        data: { requestId, status: "pending" },
    });
};
```

### 2. 背景處理

分析在背景執行,透過 SSE 推送即時更新:

```typescript
// server/src/services/workflow/executors.ts

export async function processAnalysis(requestId: string, ticker: string, analysisTime: Date, marketContext: MarketContext, workflow: WorkflowStep[]): Promise<void> {
    const startTime = Date.now();
    const tokenTracker = new TokenTracker();

    try {
        // 建立 LLM 實例
        const quickThinkingData = await createQuickThinkingLLM();
        const deepThinkingData = await createDeepThinkingLLM();

        // 初始化上下文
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

        // 執行工作流程
        for (const step of workflow) {
            // 更新步驟狀態為 processing
            await updateAnalysisRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "processing",
            });

            // 執行步驟 handler (支援 API Key 失敗重試)
            const report = await step.handler(context, step);

            // 更新步驟狀態為 completed
            await updateAnalysisRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "completed",
                report: report,
            });

            // 儲存報告到記憶體,供後續步驟使用
            step.report = report;
        }

        // 完成分析
        await updateAnalysisRequestStatus(requestId, {
            eventType: "finish",
            tokenUsage: tokenTracker.get(),
            duration: Date.now() - startTime,
        });
    } catch (error) {
        await updateAnalysisRequestStatus(requestId, {
            eventType: "error",
            error: (error as Error).message,
        });
    }
}
```

### 3. API Key 失敗重試機制

當 LLM API Key 失敗時,系統會自動切換到下一個可用的 Key:

```typescript
// 在執行步驟時,如果遇到 API Key 錯誤
const isKeyError = errorMessage.includes("API key not valid") || errorMessage.includes("429 Too Many Requests") || errorMessage.includes("Quota exceeded");

if (isKeyError && retryCount < MAX_RETRIES) {
    // 標記當前 Key 為無效
    await ApiKeyManager.reportInvalidKey("llm", quickThinkingData.keyId);

    // 取得新的 API Key
    quickThinkingData = await createQuickThinkingLLM();
    deepThinkingData = await createDeepThinkingLLM();

    // 更新上下文中的 LLM 實例
    context.llm.quick = quickThinkingData.llm;
    context.llm.deep = deepThinkingData.llm;

    // 重試
    continue;
}
```

## 分析上下文

每個分析步驟都會接收 `AnalysisContext`,包含所有必要的資訊:

```typescript
export interface AnalysisContext {
    ticker: string; // 股票代碼
    analysisTime: Date; // 分析時間
    market: MarketContext; // 市場上下文
    requestId: string; // 請求 ID
    tokenTracker: TokenTracker; // Token 追蹤器
    workflow: WorkflowStep[]; // 工作流程 (可存取其他步驟的報告)
    llm: {
        quick: ChatOpenAI; // Quick LLM
        deep: ChatOpenAI; // Deep LLM
    };
}

export interface MarketContext {
    marketType: MarketType; // 市場類型 (US, TW, HK)
    marketPhase: MarketPhase; // 市場階段
    phaseTimestamp: string; // 階段時間戳
    tradingDate: Date; // 交易日期
    marketDate: Date; // 市場時間
    config: MarketConfig; // 市場配置
    characteristics: string; // 市場特性描述
}
```

## 實時更新 (SSE)

分析引擎透過 SSE (Server-Sent Events) 推送即時更新:

### 狀態更新事件

```typescript
// server/src/services/workflow/managers.ts

export async function updateAnalysisRequestStatus(requestId: string, update: StatusUpdate): Promise<void> {
    // 更新 MongoDB
    const request = await AnalysisRequest.findOne({ requestId });
    // ... 更新邏輯 ...

    // 發送 SSE 事件
    statusEmitter.emit("status", {
        requestId,
        userId: request.userId.toString(),
        ...update,
    });
}
```

### SSE 端點

-   **單一請求**: `GET /api/analysis/status-stream?requestId=xxx`
-   **所有請求**: `GET /api/analysis/user-requests-stream`

詳細說明請參考 [實時更新](./realtime-updates.md)

## 資料模型

### AnalysisRequest

儲存分析請求的狀態和工作流程:

```typescript
{
    requestId: string;              // 唯一 ID
    userId: ObjectId;               // 使用者 ID
    ticker: string;                 // 股票代碼
    date: Date;                     // 分析時間
    tradingDate: Date;              // 交易日期 (UTC 00:00:00)
    marketType: MarketType;         // 市場類型
    marketPhase: MarketPhase;       // 市場階段
    status: string;                 // pending | processing | completed | failed
    progress: number;               // 進度 (0-100)
    workflow: WorkflowStep[];       // 工作流程步驟
    error?: string;                 // 錯誤訊息
    tokenUsage: TokenUsage;         // Token 使用量
    duration?: number;              // 執行時間 (毫秒)
    proposal?: ProposalType;        // 交易建議
    riskLevel?: number;             // 風險等級 (0-100)
}
```

### AnalysisReport

儲存每個分析步驟的報告:

```typescript
{
    ticker: string;                 // 股票代碼
    tradingDate: Date;              // 交易日期
    marketType: MarketType;         // 市場類型
    marketPhase: MarketPhase;       // 市場階段
    phaseTimestamp: string;         // 階段時間戳
    analysisType: string;           // 分析類型
    content: string;                // 分析內容
    proposal?: ProposalType;        // 交易建議
    riskLevel?: number;             // 風險等級
    metadata: {
        duration: number;           // 執行時間
        tokenUsage: TokenUsage;     // Token 使用量
        finishReason: string;       // 完成原因
        avgLogprobs: any;           // 平均 log 機率
    };
    rawData: any;                   // 原始資料
    round?: number;                 // 辯論回合數
}
```

## Token 追蹤

系統追蹤每個分析請求的 Token 使用量:

```typescript
// server/src/utils/TokenTracker.ts

export class TokenTracker {
    private inputTokens = 0;
    private outputTokens = 0;

    add(usage: { inputTokens: number; outputTokens: number }) {
        this.inputTokens += usage.inputTokens;
        this.outputTokens += usage.outputTokens;
    }

    get(): TokenUsage {
        return {
            inputTokens: this.inputTokens,
            outputTokens: this.outputTokens,
            totalTokens: this.inputTokens + this.outputTokens,
        };
    }
}
```

## 錯誤處理

### 步驟失敗

如果某個步驟失敗,整個分析會停止:

```typescript
try {
    const report = await step.handler(context, step);
    // 成功...
} catch (stepError) {
    // 更新步驟狀態為 failed
    await updateAnalysisRequestStatus(requestId, {
        stepId: step.id,
        stepStatus: "failed",
        error: stepError.message,
    });

    // 停止整個分析
    throw stepError;
}
```

### 重新分析

使用者可以重新執行失敗的分析:

```typescript
// server/src/controllers/analysisController.ts

export const retryAnalysis = async (req: Request, res: Response) => {
    const { id } = req.params;

    // 查詢原始請求
    const request = await AnalysisRequest.findById(id);

    // 重置狀態
    request.status = "pending";
    request.error = undefined;
    request.workflow.forEach((step) => {
        step.status = "idle";
    });

    await request.save();

    // 重新執行分析
    processAnalysis(/* ... */).catch(/* ... */);

    res.json({ success: true });
};
```

## 配置選項

分析引擎支援以下配置:

```bash
# 辯論回合數
MAX_DEBATE_ROUNDS=2
MAX_RISK_DEBATE_ROUNDS=1

# LLM 配置
QUICK_LLM_PROVIDER=openai
QUICK_LLM_MODEL=gpt-4o-mini
DEEP_LLM_PROVIDER=openai
DEEP_LLM_MODEL=gpt-4o
```

## API 端點

| 端點                                 | 方法   | 說明                    |
| ------------------------------------ | ------ | ----------------------- |
| `/api/analysis/analyze`              | POST   | 開始新分析              |
| `/api/analysis/requests`             | GET    | 取得使用者的分析請求    |
| `/api/analysis/requests/:id`         | GET    | 取得單一分析請求        |
| `/api/analysis/status-stream`        | GET    | SSE 狀態串流 (單一請求) |
| `/api/analysis/user-requests-stream` | GET    | SSE 狀態串流 (所有請求) |
| `/api/analysis/re-analyze/:id`       | POST   | 重新分析                |
| `/api/analysis/requests/:id`         | DELETE | 刪除分析請求            |

詳細 API 文檔請參考 [分析 API](../api/analysis.md)

## 相關文檔

-   [工作流程系統](../architecture/workflow-system.md) - 工作流程架構詳細說明
-   [實時更新](./realtime-updates.md) - SSE 實時更新功能
-   [分析 API](../api/analysis.md) - API 端點詳細說明
-   [資料模型](../architecture/data-models.md) - AnalysisRequest 和 AnalysisReport 模型
-   [API Key 管理](./api-key-management.md) - API Key 失敗重試機制

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
