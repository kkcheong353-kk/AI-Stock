import * as path from "path";
import * as fs from "fs";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { routeToVendor } from "../../dataflows/interface";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis, saveDataToFile } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_FUNDAMENTALS = process.env.VIRTUAL_MODE_FUNDAMENTALS === "true" || false;

// Helper functions (extracted from original server.ts)
function normalizeLineEndings(text: string): string {
    return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function cleanJsonString(jsonString: string): string {
    try {
        // Try to parse and re-stringify to clean up formatting
        const parsed = JSON.parse(jsonString);
        return JSON.stringify(parsed, null, 2);
    } catch {
        // If it's not valid JSON, return as-is
        return jsonString;
    }
}

export const analyzeFundamentals = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "fundamentals";
    const modelType = step.params?.modelType || "deep";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_FUNDAMENTALS) {
        console.log(`📊 Starting fundamentals analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 250));

        const duration = Date.now() - startTime;
        console.log(`✅ Fundamentals analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `基本面分析報告 (${ticker}, ${date})：\n\n公司基本面分析顯示財務狀況健康，盈利能力穩定。主要指標表現良好，估值處於合理區間。` +
                `\n\n財務指標：\n- ROE：18.5% (優於行業平均15%)\n- ROA：12.3% (優於行業平均10%)\n- 淨利率：22.1% (優於行業平均18%)\n- 負債比率：45.2% (優於行業平均55%)` +
                `\n\n估值指標：\n- PE比率：16.8倍 (行業平均18倍)\n- PB比率：2.1倍 (行業平均2.3倍)\n- PEG比率：1.2 (合理區間)\n- EV/EBITDA：11.5倍 (合理估值)` +
                `\n\n成長指標：\n- 營收增長：15.2% (YoY)\n- 淨利增長：18.7% (YoY)\n- EPS增長：16.9% (YoY)\n- 股東權益增長：12.4% (YoY)`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                fundamentalsData: `模擬基本面數據 (${ticker})：\n- 財務報表：損益表、資產負債表、現金流量表\n- 財務比率：盈利能力、償債能力、營運能力\n- 估值指標：PE、PB、PEG、EV/EBITDA\n- 成長指標：營收增長、淨利增長、EPS增長\n- 行業比較：優於行業平均水平`,
            },
        };
    }

    console.log(`📊 Starting fundamentals analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查是否存在緩存的基本面數據
        const fundamentalsFolderPath = path.join(__dirname, "..", "..", "logs", ticker, date);
        const fundamentalsFilePath = path.join(fundamentalsFolderPath, "fundamentals.json");

        let fundamentalsData: any = undefined;
        let dataSource = "api"; // 默認為從API獲取

        if (fs.existsSync(fundamentalsFilePath)) {
            try {
                console.log(`📂 Found cached fundamentals data at ${fundamentalsFilePath}, loading from file...`);
                const cachedData = JSON.parse(fs.readFileSync(fundamentalsFilePath, "utf-8"));
                fundamentalsData = cachedData.fundamentalsData;
                dataSource = "cache";
                console.log(`✅ Successfully loaded fundamentals data from cache`);
            } catch (error) {
                console.warn(`⚠️ Failed to load cached fundamentals data:`, error);
                console.log(`🔄 Falling back to API fetch`);
            }
        }

        // 如果沒有緩存數據，從API獲取
        let saveToDataFile = false;
        if (!fundamentalsData) {
            // 獲取基本面數據
            const dataFetchStartTime = Date.now();
            console.log(`📊 Starting fundamentals data fetch for ${ticker} on ${date}`);

            // 獲取財務報表數據
            const balanceSheet = await routeToVendor("get_balance_sheet", ticker, marketConfig);
            const incomeStatement = await routeToVendor("get_income_statement", ticker, marketConfig);
            const cashFlow = await routeToVendor("get_cashflow", ticker, marketConfig);

            // 合併基本面數據
            fundamentalsData = {
                balanceSheet: normalizeLineEndings(balanceSheet),
                incomeStatement: normalizeLineEndings(incomeStatement),
                cashFlow: normalizeLineEndings(cashFlow),
                timestamp: new Date().toISOString(),
            };

            console.log(`📊 Fundamentals data fetched for ${ticker}`);

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📊 Fundamentals data fetch completed in ${dataFetchDuration}ms`);
            saveToDataFile = true;
        } else {
            console.log(`📂 Using cached fundamentals data (data source: ${dataSource})`);
        }

        // 統一處理數據類型
        const processedFundamentalsData = {
            ticker,
            date,
            timestamp: new Date().toISOString(),
            fundamentalsData: typeof fundamentalsData === "string" ? fundamentalsData : JSON.stringify(fundamentalsData),
        };

        // 檢查 fundamentalsData 是否為 CSV 格式（基於環境變數）
        const isCsvFundamentalsData = process.env.DATA_FORMAT_FUNDAMENTALS === "csv";

        // 清理基本面數據以減少 token 使用量
        // 對於 CSV 數據，保持換行符以維持格式
        if (!isCsvFundamentalsData) {
            processedFundamentalsData.fundamentalsData = cleanJsonString(processedFundamentalsData.fundamentalsData);
        }

        console.log(`🧹 Cleaned fundamentals data length: ${processedFundamentalsData.fundamentalsData.length}`);

        if (saveToDataFile) {
            saveDataToFile(fundamentalsFilePath, processedFundamentalsData, fundamentalsFolderPath);
        }

        const systemMessage = `您是一位基本面分析助理，是交易決策團隊的一員。您的分析將被市場分析助理和新聞分析助理用於綜合評估，最終由決策經理做出投資建議。

專注於財務報表分析和公司價值評估，提供對公司基本面的深入洞察。以下是 ${ticker} 的基本面數據：

基本面數據：
{fundamentalsData}

您的任務是分析基本面數據並提供以下內容：

1. **財務狀況分析**：評估公司的資產負債結構、流動性和償債能力
2. **盈利能力分析**：分析公司的營收結構、毛利率、淨利率等指標
3. **成長能力分析**：評估公司的營收增長、盈利增長和業務擴張能力
4. **估值分析**：計算關鍵估值指標（PE、PB、PEG、EV/EBITDA等）並評估是否合理
5. **投資建議**：基於基本面分析提供投資建議

請提供詳細且數據驅動的基本面分析，幫助交易決策團隊做出明智的投資決定。

**輸出格式要求**：
必須在分析結尾使用以下格式：
FUNDAMENTALS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請基於提供的財務數據生成基本面分析報告。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({ fundamentalsData: processedFundamentalsData.fundamentalsData })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "fundamentals", ticker, metadata, {
            fundamentalsData: processedFundamentalsData.fundamentalsData,
        });

        console.log(`📝 Fundamentals analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Fundamentals analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};