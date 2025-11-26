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

export interface GlobalInfo {
    error: string | null;
    totalDuration: number | null;
    totalTokenUsage: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
    } | null;
}
