import fs from "fs";
import path from "path";
import { AnalysisResult, MarketContext, ProposalType } from "@/types";
import { AnalysisReport } from "@/models/AnalysisReport";
import { getConfigValue } from "@/config";

// ============================================================================
// Public API
// ============================================================================

/**
 * Get cached analysis result from file or MongoDB
 * @returns AnalysisResult if found and valid, null otherwise
 */
export async function getAnalysisCache(market: MarketContext, ticker: string, analysisType: string, round?: number): Promise<AnalysisResult | null> {
    try {
        const usePhaseSeparation = await getConfigValue<boolean>("CACHE_USE_PHASE_SEPARATION");

        // 1. Try file cache first (faster)
        const fileResult = _getFromFile(market, ticker, analysisType, usePhaseSeparation, round);
        if (fileResult) {
            return fileResult;
        }

        // 2. Fallback to MongoDB
        const mongoResult = await _getFromMongoDB(market, ticker, analysisType, usePhaseSeparation, round);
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
 * @param options.reportId - If provided, updates existing report instead of creating new one
 */
export async function saveAnalysisCache(
    market: MarketContext,
    ticker: string,
    analysisType: string,
    result: AnalysisResult,
    options?: {
        requestId?: string; // Deprecated, kept for compatibility if needed, but not used for linking
        round?: number;
        reportId?: string; // If provided, update existing report
    }
): Promise<string> {
    const round = options?.round;
    let reportId: string;
    const usePhaseSeparation = await getConfigValue<boolean>("CACHE_USE_PHASE_SEPARATION");

    if (options?.reportId) {
        // Update existing report
        reportId = options.reportId;
        await _updateInMongoDB(reportId, result);
        result.reportId = reportId;
        _updateInFile(market, ticker, analysisType, result, usePhaseSeparation, round);
    } else {
        // Create new report
        reportId = await _saveToMongoDB(market, ticker, analysisType, result, usePhaseSeparation, round);
        result.reportId = reportId;
        _saveToFile(market, ticker, analysisType, result, usePhaseSeparation, round);
    }

    return reportId;
}

// ============================================================================
// Internal Helpers - Read Operations
// ============================================================================

function _getFromFile(market: MarketContext, ticker: string, analysisType: string, usePhaseSeparation: boolean, round?: number): AnalysisResult | null {
    const { tradingDateStr, cacheTTL, marketType, phase } = market;

    // Determine directory path based on config
    const dirPath = _buildCacheDirPath(marketType, ticker, tradingDateStr, phase, usePhaseSeparation);

    if (!fs.existsSync(dirPath)) {
        return null;
    }

    // Find all matching files for this analysis type and round
    const roundSuffix = round !== undefined ? `_round${round}` : "";
    const filePattern = `${analysisType}_report${roundSuffix}_`;

    const files = fs
        .readdirSync(dirPath)
        .filter((f) => f.startsWith(filePattern) && f.endsWith(".json"))
        .sort()
        .reverse(); // Sort descending, latest timestamp first

    if (files.length === 0) {
        return null;
    }

    // Read the latest file
    const latestFile = path.join(dirPath, files[0]);
    const stats = fs.statSync(latestFile);
    const age = Date.now() - stats.mtimeMs;

    // Check TTL
    if (age >= cacheTTL) {
        console.log(`⌛ File cache expired for ${analysisType} analysis for ${ticker} on ${tradingDateStr}`);
        return null;
    }

    const cachedData = JSON.parse(fs.readFileSync(latestFile, "utf-8"));
    const phaseInfo = usePhaseSeparation ? ` (${phase})` : "";
    console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDateStr}${phaseInfo} from file: ${files[0]}`);
    return cachedData;
}

async function _getFromMongoDB(market: MarketContext, ticker: string, analysisType: string, usePhaseSeparation: boolean, round?: number): Promise<AnalysisResult | null> {
    const { tradingDate, tradingDateStr, cacheTTL, phase } = market;

    const query: any = {
        ticker,
        tradingDate, // Use Date object to match the index
        analysisType,
    };

    // Conditionally add marketPhase to query based on config
    if (usePhaseSeparation) {
        query.marketPhase = phase;
    }

    if (round !== undefined) {
        query.round = round;
    }

    // Sort by phaseTimestamp (descending) to get the latest version first
    // Then by createdAt as a secondary sort
    const report = await AnalysisReport.findOne(query).sort({ tradingDate: -1, phaseTimestamp: -1, createdAt: -1 });

    if (!report) {
        return null;
    }

    const age = Date.now() - report.updatedAt.getTime();
    if (age >= cacheTTL) {
        console.log(`⌛ MongoDB cache expired for ${analysisType} analysis for ${ticker} on ${tradingDateStr} (age: ${age}ms >= TTL: ${cacheTTL}ms)`);
        return null;
    }

    const phaseInfo = usePhaseSeparation ? ` (${phase})` : "";
    console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDateStr}${phaseInfo} (phaseTimestamp: ${report.phaseTimestamp}) from MongoDB`);
    const result = {
        content: report.content,
        proposal: report.proposal as ProposalType | null,
        riskLevel: report.riskLevel,
        metadata: report.metadata as any,
        rawData: report.rawData,
        reportId: report._id.toString(), // Return MongoDB ID
    };
    return result;
}

// ============================================================================
// Internal Helpers - Write Operations
// ============================================================================

function _saveToFile(market: MarketContext, ticker: string, analysisType: string, result: AnalysisResult, usePhaseSeparation: boolean, round?: number): void {
    const { tradingDateStr, marketType, phaseTimestamp, phase } = market;
    const cacheFilePath = _buildCacheFilePath(marketType, ticker, tradingDateStr, phaseTimestamp, phase, analysisType, usePhaseSeparation, round);
    const cacheDir = path.dirname(cacheFilePath);

    if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
    }

    fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
    const phaseInfo = usePhaseSeparation ? ` (${phase})` : "";
    console.log(`💾 Cached ${analysisType} analysis for ${ticker} on ${tradingDateStr}${phaseInfo} (${phaseTimestamp})${round !== undefined ? ` (round ${round})` : ""}`);
}

async function _saveToMongoDB(market: MarketContext, ticker: string, analysisType: string, result: AnalysisResult, usePhaseSeparation: boolean, round?: number): Promise<string> {
    const { tradingDate, tradingDateStr, marketDate, marketDateStr, marketType, phaseTimestamp, phase } = market;

    const reportData = {
        // requestId, // Removed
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

    // Upsert based on composite key: ticker + tradingDate + analysisType + round + (optional) marketPhase
    // This ensures we have one report per phase per day for each type
    // const query: any = {
    //     ticker,
    //     tradingDateStr,
    //     analysisType,
    //     // phaseTimestamp,
    //     round: round || null,
    // };

    // if (usePhaseSeparation) {
    //     query.marketPhase = phase;
    // }

    // const updatedReport = await AnalysisReport.findOneAndUpdate(query, reportData, { upsert: true, new: true });

    // if (!updatedReport || !updatedReport._id) {
    //     throw new Error(`Failed to save ${analysisType} report to MongoDB: No report returned or missing _id`);
    // }
    // Create new document instead of upsert
    const newReport = await AnalysisReport.create(reportData);

    if (!newReport || !newReport._id) {
        throw new Error(`Failed to save ${analysisType} report to MongoDB: No report returned or missing _id`);
    }

    console.log(`💾 Saved ${analysisType} report to MongoDB (ID: ${newReport._id}, Phase: ${phase}, Timestamp: ${phaseTimestamp})`);

    return newReport._id.toString();
}

async function _updateInMongoDB(reportId: string, result: AnalysisResult): Promise<void> {
    const updateData = {
        content: result.content,
        proposal: result.proposal,
        riskLevel: result.riskLevel,
        metadata: result.metadata,
        rawData: result.rawData || {},
        updatedAt: new Date(),
    };

    const updatedReport = await AnalysisReport.findByIdAndUpdate(reportId, updateData, { new: true });

    if (!updatedReport) {
        throw new Error(`Failed to update report ${reportId} in MongoDB`);
    }

    console.log(`💾 Updated report ${reportId} in MongoDB`);
}

function _updateInFile(market: MarketContext, ticker: string, analysisType: string, result: AnalysisResult, usePhaseSeparation: boolean, round?: number): void {
    const { tradingDateStr, marketType, phaseTimestamp, phase } = market;
    const cacheFilePath = _buildCacheFilePath(marketType, ticker, tradingDateStr, phaseTimestamp, phase, analysisType, usePhaseSeparation, round);
    const cacheDir = path.dirname(cacheFilePath);

    if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
    }

    fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
    const phaseInfo = usePhaseSeparation ? ` (${phase})` : "";
    console.log(`💾 Updated ${analysisType} analysis cache for ${ticker} on ${tradingDateStr}${phaseInfo} (${phaseTimestamp})${round !== undefined ? ` (round ${round})` : ""}`);
}

// ============================================================================
// Internal Helpers - Utilities
// ============================================================================

function _buildCacheDirPath(marketType: string, ticker: string, tradingDateStr: string, phase: string, usePhaseSeparation: boolean): string {
    // Conditionally include phase directory based on config
    if (usePhaseSeparation) {
        return path.join(__dirname, "..", "..", "logs", marketType, ticker, tradingDateStr, phase);
    } else {
        return path.join(__dirname, "..", "..", "logs", marketType, ticker, tradingDateStr);
    }
}

function _buildCacheFilePath(
    marketType: string,
    ticker: string,
    tradingDateStr: string,
    phaseTimestamp: string,
    phase: string,
    analysisType: string,
    usePhaseSeparation: boolean,
    round?: number
): string {
    const roundSuffix = round !== undefined ? `_round${round}` : "";
    // Include phaseTimestamp in filename to preserve all versions (e.g., _0930, _1600)
    const timestampSuffix = `_${phaseTimestamp.replace(/[:\-]/g, "")}`;

    const dirPath = _buildCacheDirPath(marketType, ticker, tradingDateStr, phase, usePhaseSeparation);
    return path.join(dirPath, `${analysisType}_report${roundSuffix}${timestampSuffix}.json`);
}
