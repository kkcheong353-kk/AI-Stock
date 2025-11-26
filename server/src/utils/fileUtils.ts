import fs from "fs";
import path from "path";
import { AnalysisResult, MarketType } from "@/types";
import { getMarketPhase } from "@/utils/helpers";
import { Report } from "@/models/Report";

export function saveDataToFile(data: any, filePath: string): void {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export async function getCachedAnalysis(marketType: MarketType, ticker: string, analysisTime: Date, analysisType: string, round?: number): Promise<AnalysisResult | null> {
    try {
        const { phase, tradingDate, cacheTTL } = getMarketPhase(marketType, analysisTime);
        const roundSuffix = round !== undefined ? `_round${round}` : "";

        // 1. Check File Cache
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType, ticker, tradingDate, phase, `${analysisType}_report${roundSuffix}.json`);

        if (fs.existsSync(cacheFilePath)) {
            const stats = fs.statSync(cacheFilePath);
            const age = Date.now() - stats.mtimeMs;

            // Check TTL
            if (age < cacheTTL) {
                const cachedData = JSON.parse(fs.readFileSync(cacheFilePath, "utf-8"));
                console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase}) from file`);
                return cachedData;
            } else {
                console.log(`⌛ File cache expired for ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase})`);
            }
        }

        // 2. Check MongoDB Cache (Fallback)
        console.log(`🔍 Checking MongoDB for cached ${analysisType} analysis...`);
        const query: any = {
            ticker,
            date: tradingDate,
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
                console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase}) from MongoDB`);
                return {
                    content: report.content,
                    proposal: report.proposal as "買入" | "持有" | "賣出" | null,
                    riskLevel: report.riskLevel,
                    metadata: report.metadata as any,
                    rawData: report.rawData,
                };
            } else {
                console.log(`⌛ MongoDB cache expired for ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase})`);
            }
        }

        return null;
    } catch (error) {
        console.warn(`⚠️ Failed to load cached ${analysisType} analysis:`, error);
        return null;
    }
}

export function saveCachedAnalysis(marketType: MarketType, ticker: string, analysisTime: Date, analysisType: string, result: any, round?: number): void {
    try {
        const { phase, tradingDate } = getMarketPhase(marketType, analysisTime);
        const roundSuffix = round !== undefined ? `_round${round}` : "";
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType, ticker, tradingDate, phase, `${analysisType}_report${roundSuffix}.json`);
        const cacheDir = path.dirname(cacheFilePath);
        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }
        fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
        console.log(`💾 Cached ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase})${round !== undefined ? ` (round ${round})` : ""}`);
    } catch (error) {
        console.error(`❌ Failed to save file cache for ${analysisType}:`, error);
    }
}
