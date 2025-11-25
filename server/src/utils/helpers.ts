import { LangChainResponse, TokenUsage, AnalysisMetadata } from "../types/common";
import { AnalysisResult } from "../types/analysis";

// Helper function to safely extract token usage from LangChain response
export function extractTokenUsage(result: LangChainResponse): TokenUsage {
    return {
        inputTokens: result.response_metadata?.tokenUsage?.promptTokens || result.usage_metadata?.input_tokens || 0,
        outputTokens: result.response_metadata?.tokenUsage?.completionTokens || result.usage_metadata?.output_tokens || 0,
        totalTokens: result.response_metadata?.tokenUsage?.totalTokens || result.usage_metadata?.total_tokens || 0,
    };
}

// Helper function to safely extract finish reason from LangChain response
export function extractFinishReason(result: LangChainResponse): string {
    return result.response_metadata?.finishReason || result.additional_kwargs?.finishReason || "unknown";
}

// Helper function to safely extract avg logprobs from LangChain response
export function extractAvgLogprobs(result: LangChainResponse): string | number {
    return result.response_metadata?.avgLogprobs || "unknown";
}

// Helper function to clean JSON strings by removing excessive whitespace and formatting
export function cleanJsonString(jsonString: string): string {
    try {
        const parsed = JSON.parse(jsonString);
        return JSON.stringify(parsed);
    } catch (error) {
        return jsonString
            .replace(/\s+/g, " ")
            .replace(/\n+/g, " ")
            .trim();
    }
}

// Helper function to normalize line endings by replacing \r\n with \n
export function normalizeLineEndings(text: string): string {
    return text.replace(/\r\n/g, "\n");
}

export function extractProposal(content: string, analysisType: string): "買入" | "持有" | "賣出" | null {
    const normalizedType = analysisType.replace(/_/g, " ").toUpperCase();
    const regex = new RegExp(`${normalizedType} ANALYSIS PROPOSAL: \\*\\*(買入|持有|賣出)\\*\\*`, "i");
    const match = content.match(regex);
    if (match && match[1]) {
        return match[1] as "買入" | "持有" | "賣出";
    }
    const genericRegex = /ANALYSIS PROPOSAL: \*\*(買入|持有|賣出)\*\*/i;
    const genericMatch = content.match(genericRegex);
    if (genericMatch && genericMatch[1]) {
        return genericMatch[1] as "買入" | "持有" | "賣出";
    }
    return null;
}

export function extractRiskLevel(content: string): number | null {
    const regex = /RISK LEVEL: \*\*(\d{1,3})\*\*/i;
    const match = content.match(regex);
    if (match && match[1]) {
        const level = parseInt(match[1], 10);
        return level >= 0 && level <= 100 ? level : null;
    }
    return null;
}

export function extractResponseMetadata(result: LangChainResponse): { tokenUsage: TokenUsage; finishReason: string; avgLogprobs: any } {
    return {
        tokenUsage: extractTokenUsage(result),
        finishReason: extractFinishReason(result),
        avgLogprobs: extractAvgLogprobs(result),
    };
}

export function createAnalysisMetadata(startTime: number, result: LangChainResponse): AnalysisMetadata {
    const duration = Date.now() - startTime;
    const { tokenUsage, finishReason, avgLogprobs } = extractResponseMetadata(result);
    return {
        duration,
        tokenUsage,
        finishReason,
        avgLogprobs,
    };
}

export function enrichAnalysisResult(content: string, analysisType: string, ticker: string, metadata: AnalysisMetadata, rawData?: any): AnalysisResult {
    // Normalize analysis type for logging (e.g., "risk_judge" -> "Risk judge")
    const normalizedType = analysisType.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

    console.log(`✅ ${normalizedType} completed for ${ticker} in ${metadata.duration}ms`);
    console.log(`📝 ${normalizedType} result (first 50 chars): ${content.slice(0, 50)}...`);
    console.log(`📊 Token usage: ${metadata.tokenUsage.inputTokens} input, ${metadata.tokenUsage.outputTokens} output, ${metadata.tokenUsage.totalTokens} total`);
    console.log(`📋 Response metadata: finish_reason=${metadata.finishReason}, avg_logprobs=${metadata.avgLogprobs}`);

    return {
        content,
        proposal: extractProposal(content, analysisType),
        riskLevel: extractRiskLevel(content),
        metadata,
        rawData,
    };
}