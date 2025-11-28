export interface WorkflowStep {
    id: string;
    label: string;
    status: "idle" | "processing" | "completed" | "failed";
    description?: string;
    analysisType: string;
    params?: {
        llmModel?: string;
        round?: number;
    };
    report?: AnalysisResult;
    updatedAt?: Date;
}

export interface AnalysisMetadata {
    duration: number;
    tokenUsage: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
    };
    finishReason: string;
    avgLogprobs: string;
}

export interface AnalysisResult {
    content: string;
    metadata: AnalysisMetadata;
    rawData?: Record<string, any>;
}

export interface AnalysisMetaInfo {
    // 請求基本資訊
    ticker: string | null;
    tradingDateStr: string | null;
    marketType: string | null;
    createdAt: string | null;
    // 分析結果資訊
    proposal: string | null;
    riskLevel: number | null;
    // 執行狀態資訊
    error: string | null;
    totalDuration: number | null;
    totalTokenUsage: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
    } | null;
}
