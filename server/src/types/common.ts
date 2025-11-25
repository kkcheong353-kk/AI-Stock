export interface TokenUsage {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
}

export interface AnalysisMetadata {
    duration: number;
    tokenUsage: TokenUsage;
    finishReason: string;
    avgLogprobs: string | number;
}

// LangChain response types (loosely typed to handle API variations)
export interface LangChainTokenUsage {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
}

export interface LangChainResponseMetadata {
    tokenUsage?: LangChainTokenUsage;
    finishReason?: string;
    avgLogprobs?: string | number;
}

export interface LangChainUsageMetadata {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
}

export interface LangChainAdditionalKwargs {
    finishReason?: string;
}

export interface LangChainResponse {
    content: string | any[];
    response_metadata?: LangChainResponseMetadata;
    usage_metadata?: LangChainUsageMetadata;
    additional_kwargs?: LangChainAdditionalKwargs;
    tool_calls?: any[];
}