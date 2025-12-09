import { MarketType, MarketPhase, LangChainResponse, TokenUsage, AnalysisMetadata, AnalysisResult, MarketContext, ProposalType } from "@/types";
import { format, toZonedTime } from "date-fns-tz";
import crypto from "crypto";
// getMarketPhase has been migrated to marketConfigHelper.ts
// Please use getMarketPhaseV2 (or just getMarketPhase from there)

// --- Time & Market Phase Helpers ---

/**
 * Parses "HH:MM" string into minutes from midnight
 */
export function parseTimeOfDay(timeStr: string): number {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours * 60 + minutes;
}

/**
 * Formats a Date object to "HH:MM" string in the specified timezone
 */
export function formatHourMinute(date: Date, timezone: string): string {
    return format(toZonedTime(date, timezone), "HH:mm");
}

/**
 * Converts a Date object to a specific timezone
 */
export function convertToTimezone(date: Date, timezone: string): Date {
    return toZonedTime(date, timezone);
}

/**
 * Formats a Date object to "YYYY-MM-DD" string (for DB/Logs)
 */
export function formatDateToString(date: Date): string {
    return date.toISOString().split("T")[0];
}

/**
 * Determines the trading date based on market time.
 * Currently uses the calendar date of the market time.
 */
export function getTradingDate(marketTime: Date): string {
    return format(marketTime, "yyyy-MM-dd");
}

// --- Cache Validation Helpers ---

/**
 * 驗證快取結果的完整性,區分完整分析和 Early Save
 *
 * @param cachedResult - getCachedAnalysis 返回的結果
 * @param requiredFields - rawData 中必須存在的欄位名稱陣列 (用於 Early Save 驗證)
 * @returns { isComplete: boolean, rawData?: any }
 *
 * @example
 * // Market Analysis
 * const { isComplete, rawData } = validateCachedResult(cachedResult, ['stockData', 'indicators']);
 * if (isComplete) return cachedResult;
 * if (rawData) { stockData = rawData.stockData; indicators = rawData.indicators; }
 *
 * // Fundamentals Analysis
 * const { isComplete, rawData } = validateCachedResult(cachedResult, ['fundamentals', 'balanceSheet', 'cashflow', 'incomeStatement']);
 *
 * // News Analysis
 * const { isComplete, rawData } = validateCachedResult(cachedResult, ['companyNews', 'globalNews']);
 */
export function validateCachedResult(cachedResult: AnalysisResult | null, requiredFields?: string[]): { isComplete: boolean; rawData?: any } {
    if (!cachedResult) {
        return { isComplete: false };
    }

    // 判斷是否為完整且有效的分析結果
    const isCompleteAnalysis =
        cachedResult.content && // 有內容
        cachedResult.content.trim() !== "" && // 內容不是空字串
        cachedResult.metadata?.finishReason !== "data_fetch_only"; // 不是 Early Save

    if (isCompleteAnalysis) {
        return { isComplete: true };
    }

    // Early Save: 檢查是否有所有必需的 rawData 欄位
    if (requiredFields && cachedResult.rawData) {
        const hasAllFields = requiredFields.every((field) => cachedResult.rawData?.[field]);

        if (hasAllFields) {
            return { isComplete: false, rawData: cachedResult.rawData };
        }
    }

    return { isComplete: false };
}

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
        return jsonString.replace(/\s+/g, " ").replace(/\n+/g, " ").trim();
    }
}

// Helper function to normalize line endings by replacing \r\n with \n
export function normalizeLineEndings(text: string): string {
    return text.replace(/\r\n/g, "\n");
}

export function extractProposal(content: string, analysisType: string): ProposalType | null {
    const normalizedType = analysisType.replace(/_/g, " ").toUpperCase();
    const proposalPattern = Object.values(ProposalType).join("|");
    const regex = new RegExp(`${normalizedType} ANALYSIS PROPOSAL: \\*\\*(${proposalPattern})\\*\\*`, "i");
    const match = content.match(regex);
    if (match && match[1]) {
        return match[1] as ProposalType;
    }
    const genericRegex = new RegExp(`ANALYSIS PROPOSAL: \\*\\*(${proposalPattern})\\*\\*`, "i");
    const genericMatch = content.match(genericRegex);
    if (genericMatch && genericMatch[1]) {
        return genericMatch[1] as ProposalType;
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

/**
 * Generates a unique request ID
 */
export function generateRequestId(): string {
    return crypto.randomUUID();
}
