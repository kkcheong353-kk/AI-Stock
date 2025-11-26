import fs from "fs";
import path from "path";
import { AnalysisResult, MarketContext, ProposalType } from "@/types";
import { Report } from "@/models/Report";

// ============================================================================
// Public API
// ============================================================================

/**
 * Get cached analysis result from file or MongoDB
 * @returns AnalysisResult if found and valid, null otherwise
 */
export async function getAnalysisCache(market: MarketContext, ticker: string, analysisType: string, round?: number): Promise<AnalysisResult | null> {
    try {
        // 1. Try file cache first (faster)
        const fileResult = _getFromFile(market, ticker, analysisType, round);
        if (fileResult) {
            return fileResult;
        }

        // 2. Fallback to MongoDB
        const mongoResult = await _getFromMongoDB(market, ticker, analysisType, round);
        if (mongoResult) {
            return mongoResult;
        }

        return null;
    } catch (error) {
        console.warn(`⚠️ Failed to load cached ${analysisType} analysis:`, error);
        return null;
    }
}

/**
 * Save analysis result to file cache and optionally to MongoDB
 * @param options.requestId - If provided, also saves to MongoDB
 * @param options.round - Round number for debate-style analysis
 */
export async function saveAnalysisCache(
    market: MarketContext,
    ticker: string,
    analysisType: string,
    result: AnalysisResult,
    options?: {
        requestId?: string;
        round?: number;
    }
): Promise<void> {
    try {
        const round = options?.round;

        // 1. Always save to file cache (fast, offline-capable)
        _saveToFile(market, ticker, analysisType, result, round);

        // 2. Optionally save to MongoDB (persistent, queryable)
        if (options?.requestId) {
            await _saveToMongoDB(market, ticker, analysisType, result, options.requestId, round);
        }
    } catch (error) {
        console.error(`❌ Failed to save ${analysisType} cache:`, error);
    }
}

// ============================================================================
// Internal Helpers - Read Operations
// ============================================================================

function _getFromFile(market: MarketContext, ticker: string, analysisType: string, round?: number): AnalysisResult | null {
    const { phase, tradingDateStr, cacheTTL, marketType } = market;
    const cacheFilePath = _buildCacheFilePath(marketType, ticker, tradingDateStr, phase, analysisType, round);

    if (!fs.existsSync(cacheFilePath)) {
        return null;
    }

    const stats = fs.statSync(cacheFilePath);
    const age = Date.now() - stats.mtimeMs;

    // Check TTL
    if (age >= cacheTTL) {
        console.log(`⌛ File cache expired for ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase})`);
        return null;
    }

    const cachedData = JSON.parse(fs.readFileSync(cacheFilePath, "utf-8"));
    console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase}) from file`);
    return cachedData;
}

async function _getFromMongoDB(market: MarketContext, ticker: string, analysisType: string, round?: number): Promise<AnalysisResult | null> {
    const { phase, tradingDateStr, cacheTTL } = market;

    console.log(`🔍 Checking MongoDB for cached ${analysisType} analysis...`);

    const query = _buildMongoQuery(ticker, tradingDateStr, phase, analysisType, round);
    const report = await Report.findOne(query).sort({ createdAt: -1 });

    if (!report) {
        return null;
    }

    const age = Date.now() - report.createdAt.getTime();
    if (age >= cacheTTL) {
        console.log(`⌛ MongoDB cache expired for ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase})`);
        return null;
    }

    console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase}) from MongoDB`);
    return {
        content: report.content,
        proposal: report.proposal as ProposalType | null,
        riskLevel: report.riskLevel,
        metadata: report.metadata as any,
        rawData: report.rawData,
    };
}

// ============================================================================
// Internal Helpers - Write Operations
// ============================================================================

function _saveToFile(market: MarketContext, ticker: string, analysisType: string, result: AnalysisResult, round?: number): void {
    const { phase, tradingDateStr, marketType } = market;
    const cacheFilePath = _buildCacheFilePath(marketType, ticker, tradingDateStr, phase, analysisType, round);
    const cacheDir = path.dirname(cacheFilePath);

    if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
    }

    fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
    console.log(`💾 Cached ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase})${round !== undefined ? ` (round ${round})` : ""}`);
}

async function _saveToMongoDB(market: MarketContext, ticker: string, analysisType: string, result: AnalysisResult, requestId: string, round?: number): Promise<void> {
    const { phase, tradingDate, tradingDateStr, marketDate, marketDateStr, marketType, phaseTimestamp } = market;

    const reportData = {
        requestId,
        ticker,
        tradingDate,
        tradingDateStr,
        marketDate,
        marketDateStr,
        marketType,
        marketPhase: phase,
        phaseTimestamp,
        analysisType,
        content: result.content,
        proposal: result.proposal,
        riskLevel: result.riskLevel,
        metadata: result.metadata,
        rawData: result.rawData || {},
        round: round || null,
    };

    await Report.findOneAndUpdate({ requestId, analysisType, round: round || null }, reportData, { upsert: true, new: true });
    console.log(`💾 Saved ${analysisType} report to MongoDB for request ${requestId} (Phase: ${phase})`);
}

// ============================================================================
// Internal Helpers - Utilities
// ============================================================================

function _buildCacheFilePath(marketType: string, ticker: string, tradingDateStr: string, phase: string, analysisType: string, round?: number): string {
    const roundSuffix = round !== undefined ? `_round${round}` : "";
    return path.join(__dirname, "..", "logs", marketType, ticker, tradingDateStr, phase, `${analysisType}_report${roundSuffix}.json`);
}

function _buildMongoQuery(ticker: string, tradingDateStr: string, phase: string, analysisType: string, round?: number): any {
    const query: any = {
        ticker,
        tradingDateStr,
        analysisType,
        marketPhase: phase,
    };

    if (round !== undefined) {
        query.round = round;
    }

    return query;
}
