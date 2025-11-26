import { MarketType, MarketPhase, LangChainResponse, TokenUsage, AnalysisMetadata, AnalysisResult } from "@/types";
import { MARKET_CHARACTERISTICS } from "@/config/marketConfigs";
import { format, toZonedTime } from "date-fns-tz";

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

/**
 * Determines the market phase, trading date, and cache TTL.
 */
export function getMarketPhase(marketType: MarketType, analysisTime: Date) {
    const config = MARKET_CHARACTERISTICS[marketType];
    if (!config) {
        throw new Error(`Unknown market type: ${marketType}`);
    }

    // 1. Handle 24/7 Markets (Crypto, Commodity)
    if (config.is24x7) {
        return {
            phase: MarketPhase.INTRADAY, // Always intraday-like
            tradingDate: formatDateToString(analysisTime), // UTC or relevant timezone date
            description: "24/7 Market",
            cacheTTL: 5 * 60 * 1000, // 5 minutes fixed TTL
        };
    }

    // 2. Handle Stock Markets (US, HK, CN)
    const marketTime = convertToTimezone(analysisTime, config.timezone);
    const tradingDate = getTradingDate(marketTime);
    const timeStr = formatHourMinute(analysisTime, config.timezone);
    const currentMinutes = parseTimeOfDay(timeStr);

    const preMarketStart = parseTimeOfDay(config.preMarketStart || "00:00");
    const marketOpen = parseTimeOfDay(config.marketOpen);
    const marketClose = parseTimeOfDay(config.marketClose);
    const postMarketEnd = parseTimeOfDay(config.postMarketEnd || "23:59");

    let phase: MarketPhase;
    let description: string;
    let cacheTTL: number;

    if (currentMinutes >= preMarketStart && currentMinutes < marketOpen) {
        // Pre-market
        phase = MarketPhase.PRE_MARKET;
        description = "Pre-market";
        cacheTTL = 10 * 60 * 1000; // 10 mins
    } else if (currentMinutes >= marketOpen && currentMinutes < marketClose) {
        // Intraday
        phase = MarketPhase.INTRADAY;
        description = "Intraday";
        cacheTTL = 5 * 60 * 1000; // 5 mins
    } else if (currentMinutes >= marketClose && currentMinutes < postMarketEnd) {
        // Post-market
        phase = MarketPhase.POST_MARKET;
        description = "Post-market";
        cacheTTL = 10 * 60 * 1000; // 10 mins
    } else {
        // Closed / Overnight
        phase = MarketPhase.POST_MARKET; // Treat as closed/post-market
        description = "Market Closed";
        cacheTTL = 24 * 60 * 60 * 1000; // Long TTL (24h) until next pre-market
    }

    return {
        phase,
        tradingDate,
        description,
        cacheTTL,
    };
}

// --- Response Processing Helpers ---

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
