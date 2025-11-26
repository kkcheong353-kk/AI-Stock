import fs from "fs";
import path from "path";
import { AnalysisResult, MarketType, ProposalType, MarketContext } from "@/types";
import { Report } from "@/models/Report";

export function saveDataToFile(data: any, filePath: string): void {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export async function getCachedAnalysis(market: MarketContext, ticker: string, analysisType: string, round?: number): Promise<AnalysisResult | null> {
    try {
        const { phase, tradingDateStr, cacheTTL, marketType } = market;
        const roundSuffix = round !== undefined ? `_round${round}` : "";

        // 1. Check File Cache
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType, ticker, tradingDateStr, phase, `${analysisType}_report${roundSuffix}.json`);

        if (fs.existsSync(cacheFilePath)) {
            const stats = fs.statSync(cacheFilePath);
            const age = Date.now() - stats.mtimeMs;

            // Check TTL
            if (age < cacheTTL) {
                const cachedData = JSON.parse(fs.readFileSync(cacheFilePath, "utf-8"));
                console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase}) from file`);
                return cachedData;
            } else {
                console.log(`⌛ File cache expired for ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase})`);
            }
        }

        // 2. Check MongoDB Cache (Fallback)
        console.log(`🔍 Checking MongoDB for cached ${analysisType} analysis...`);
        const query: any = {
            ticker,
            tradingDateStr, // Use string for exact match
            analysisType,
            marketPhase: phase,
        };

        if (round !== undefined) {
            query.round = round;
        }

        const report = await Report.findOne(query).sort({ createdAt: -1 });

        if (report) {
            const age = Date.now() - report.createdAt.getTime();
            if (age < cacheTTL) {
                console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase}) from MongoDB`);
                return {
                    content: report.content,
                    proposal: report.proposal as ProposalType | null,
                    riskLevel: report.riskLevel,
                    metadata: report.metadata as any,
                    rawData: report.rawData,
                };
            } else {
                console.log(`⌛ MongoDB cache expired for ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase})`);
            }
        }

        return null;
    } catch (error) {
        console.warn(`⚠️ Failed to load cached ${analysisType} analysis:`, error);
        return null;
    }
}

export function saveCachedAnalysis(market: MarketContext, ticker: string, analysisType: string, result: any, round?: number): void {
    try {
        const { phase, tradingDateStr, marketType } = market;
        const roundSuffix = round !== undefined ? `_round${round}` : "";
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType, ticker, tradingDateStr, phase, `${analysisType}_report${roundSuffix}.json`);
        const cacheDir = path.dirname(cacheFilePath);
        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }
        fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
        console.log(`💾 Cached ${analysisType} analysis for ${ticker} on ${tradingDateStr} (${phase})${round !== undefined ? ` (round ${round})` : ""}`);
    } catch (error) {
        console.error(`❌ Failed to save file cache for ${analysisType}:`, error);
    }
}
