import * as path from "path";
import * as fs from "fs";
import { AnalysisResult } from "../types/analysis";
import { Report } from "../models/Report";

// 通用函數：保存數據到檔案
export function saveDataToFile(filePath: string, data: any, folderPath?: string): void {
    try {
        // 確保資料夾存在（如果提供）
        if (folderPath && !fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }

        // 將數據序列化為 JSON 並寫入檔案
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
        console.log(`💾 Data saved to ${filePath}`);
    } catch (error) {
        console.error(`❌ Failed to save data to file:`, error);
    }
}

// 通用函數：獲取快取的分析報告
export async function getCachedAnalysis(marketType: string, ticker: string, date: string, analysisType: string, round?: number): Promise<AnalysisResult | null> {
    try {
        // 1. Try file cache first
        const roundSuffix = round !== undefined ? `_round${round}` : "";
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType || "unknown", ticker, date, `${analysisType}_report${roundSuffix}.json`);
        if (fs.existsSync(cacheFilePath)) {
            const cachedData = JSON.parse(fs.readFileSync(cacheFilePath, "utf-8"));
            console.log(`📂 Found cached ${analysisType} analysis for ${ticker} on ${date}${round !== undefined ? ` (round ${round})` : ""}${marketType ? ` (${marketType})` : ""}`);
            return cachedData;
        }

        // 2. Try MongoDB if file cache missing
        const query: any = { ticker, date, analysisType, round: round || null };
        const report = await Report.findOne(query).sort({ createdAt: -1 });
        if (report) {
            console.log(`📂 Found cached ${analysisType} analysis in MongoDB for ${ticker} on ${date}`);
            return {
                content: report.content,
                proposal: report.proposal as "買入" | "持有" | "賣出" | null,
                riskLevel: report.riskLevel as number | null,
                metadata: report.metadata,
                rawData: report.rawData,
            } as AnalysisResult;
        }
    } catch (error) {
        console.warn(`⚠️ Failed to load cached ${analysisType} analysis:`, error);
    }
    return null;
}

// 通用函數：保存分析報告到快取
export function saveCachedAnalysis(marketType: string, ticker: string, date: string, analysisType: string, result: AnalysisResult, round?: number): void {
    try {
        const roundSuffix = round !== undefined ? `_round${round}` : "";
        const cacheFilePath = path.join(__dirname, "..", "logs", marketType || "unknown", ticker, date, `${analysisType}_report${roundSuffix}.json`);
        const cacheDir = path.dirname(cacheFilePath);
        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }
        fs.writeFileSync(cacheFilePath, JSON.stringify(result, null, 2), "utf-8");
        console.log(`💾 Cached ${analysisType} analysis for ${ticker} on ${date}${round !== undefined ? ` (round ${round})` : ""}${marketType ? ` (${marketType})` : ""}`);
    } catch (error) {
        console.error(`❌ Failed to cache ${analysisType} analysis:`, error);
    }
}