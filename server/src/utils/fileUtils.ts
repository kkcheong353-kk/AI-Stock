import fs from "fs";
import path from "path";
import { AnalysisResult, MarketType } from "@/types";
import { getMarketPhase } from "@/utils/helpers";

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

        // Construct cache path: logs/{marketType}/{ticker}/{tradingDate}/{phase}/{analysisType}_report{round}.json
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType, ticker, tradingDate, phase, `${analysisType}_report${roundSuffix}.json`);

        if (fs.existsSync(cacheFilePath)) {
            const stats = fs.statSync(cacheFilePath);
            const age = Date.now() - stats.mtimeMs;

            // Check TTL
            if (age < cacheTTL) {
                const cachedData = JSON.parse(fs.readFileSync(cacheFilePath, "utf-8"));
                console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase})`);
                return cachedData;
            } else {
                console.log(`⌛ Cache expired for ${analysisType} analysis for ${ticker} on ${tradingDate} (${phase})`);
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

        saveDataToFile(result, cacheFilePath);
        console.log(`💾 Saved ${analysisType} analysis to file cache: ${cacheFilePath}`);
    } catch (error) {
        console.error(`❌ Failed to save file cache for ${analysisType}:`, error);
    }
}
