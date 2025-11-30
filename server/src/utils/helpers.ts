import { MarketType, MarketPhase, LangChainResponse, TokenUsage, AnalysisMetadata, AnalysisResult, MarketContext, ProposalType } from "@/types";
import { MARKET_CHARACTERISTICS, MARKET_CONFIGS } from "@/config/marketConfigs";
import { format, toZonedTime } from "date-fns-tz";
import crypto from "crypto";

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
export function getMarketPhase(marketType: MarketType, analysisTime: Date): MarketContext {
    const characteristics = MARKET_CHARACTERISTICS[marketType];
    if (!characteristics) {
        throw new Error(`Failed to get market characteristics for type "${marketType}". ` + `This market type is not configured in MARKET_CHARACTERISTICS.`);
    }

    const marketTime = convertToTimezone(analysisTime, characteristics.timezone);
    const marketDateStr = format(marketTime, "yyyy-MM-dd"); // Local market date only (consistent with marketDate)
    const marketDate = new Date(marketDateStr); // Normalized to midnight (UTC 00:00:00)
    const timeStr = format(marketTime, "HH:mm");
    const phaseTimestampStr = format(marketTime, "yy-MM-dd_HH:mm");

    // 1. Handle 24/7 Markets (Crypto, Commodity)
    if (characteristics.is24x7) {
        const tradingDateStr = formatDateToString(analysisTime);
        return {
            marketType,
            phase: MarketPhase.INTRADAY, // Always intraday-like
            tradingDate: new Date(tradingDateStr), // UTC 00:00:00
            tradingDateStr,
            marketDate,
            marketDateStr,
            phaseTimestamp: phaseTimestampStr,
            description: "24/7 Market",
            cacheTTL: 5 * 60 * 1000, // 5 minutes fixed TTL
            config: MARKET_CONFIGS[marketType],
            characteristics: characteristics,
        };
    }

    // 2. Handle Stock Markets (US, HK, CN)
    const currentMinutes = parseTimeOfDay(timeStr);
    const dayOfWeek = marketTime.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

    const preMarketStart = parseTimeOfDay(characteristics.preMarketStart || "00:00");
    const marketOpen = parseTimeOfDay(characteristics.marketOpen);
    const marketClose = parseTimeOfDay(characteristics.marketClose);
    const postMarketEnd = parseTimeOfDay(characteristics.postMarketEnd || "23:59");

    let phase: MarketPhase;
    let description: string;
    let cacheTTL: number;
    let tradingDateStr = format(marketTime, "yyyy-MM-dd"); // Default to current calendar date

    // Check for Weekend (Saturday/Sunday)
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    if (isWeekend) {
        // Weekend Logic: Roll to Next Monday
        const daysToAdd = dayOfWeek === 6 ? 2 : 1; // Sat -> +2 (Mon), Sun -> +1 (Mon)
        const nextMonday = new Date(marketTime);
        nextMonday.setDate(marketTime.getDate() + daysToAdd);
        tradingDateStr = format(nextMonday, "yyyy-MM-dd");

        phase = MarketPhase.CLOSED;
        description = "Weekend (Closed)";
        cacheTTL = 2 * 60 * 60 * 1000; // 2 hours TTL for weekend updates
    } else {
        // Weekday Logic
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
            if (currentMinutes < preMarketStart) {
                // Early Morning (Before Pre-market) of the CURRENT trading day
                // Do NOT roll to next day.
                // tradingDateStr remains as format(marketTime, "yyyy-MM-dd") (which is the default)

                phase = MarketPhase.CLOSED;
                description = "Market Closed (Early Morning)";
                cacheTTL = 12 * 60 * 60 * 1000; // 12 hours
            } else {
                // Late Night (After Post-market) -> Roll to Next Trading Day
                const isFriday = dayOfWeek === 5;
                const daysToAdd = isFriday ? 3 : 1; // Fri -> +3 (Mon), Mon-Thu -> +1 (Next Day)

                const nextTradingDay = new Date(marketTime);
                nextTradingDay.setDate(marketTime.getDate() + daysToAdd);
                tradingDateStr = format(nextTradingDay, "yyyy-MM-dd");

                phase = MarketPhase.CLOSED;
                description = "Market Closed (Next Day Prep)";

                if (isFriday) {
                    // Friday Night -> Weekend Logic (Short TTL)
                    cacheTTL = 12 * 60 * 60 * 1000; // 12 hours
                } else {
                    // Weekday Night -> Long TTL
                    cacheTTL = 12 * 60 * 60 * 1000; // 12 hours
                }
            }
        }
    }

    return {
        marketType,
        phase,
        tradingDate: new Date(tradingDateStr), // Normalized Date object
        tradingDateStr,
        marketDate,
        marketDateStr,
        phaseTimestamp: phaseTimestampStr,
        description,
        cacheTTL,
        config: MARKET_CONFIGS[marketType],
        characteristics: characteristics,
    };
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
