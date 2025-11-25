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
const VIRTUAL_MODE_NEWS = process.env.VIRTUAL_MODE_NEWS === "true" || false;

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

export const analyzeNews = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "news";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_NEWS) {
        console.log(`📰 Starting news analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 150));

        const duration = Date.now() - startTime;
        console.log(`✅ News analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `新聞分析報告 (${ticker}, ${date})：\n\n近期新聞顯示公司業績穩健增長，市場對其前景保持樂觀態度。主要新聞焦點包括季度業績超預期、新產品發布以及行業合作協議。` +
                `\n\n新聞摘要：\n- 業績新聞：季度營收增長15%，超出市場預期\n- 產品新聞：新產品線獲得市場好評\n- 行業新聞：與主要合作夥伴簽署戰略協議\n- 市場新聞：行業整體趨勢向好，競爭格局穩定` +
                `\n\n新聞情緒：正面新聞佔比75%，中性新聞佔比20%，負面新聞佔比5%。整體市場情緒偏向樂觀。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                newsData: `模擬新聞數據 (${ticker})：\n- 新聞來源：10個主要財經媒體\n- 時間範圍：過去7天\n- 正面新聞：7篇\n- 中性新聞：2篇\n- 負面新聞：1篇\n- 總字數：約5000字`,
            },
        };
    }

    console.log(`📰 Starting news analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 檢查是否存在緩存的新聞數據
        const newsFolderPath = path.join(__dirname, "..", "..", "logs", ticker, date);
        const newsFilePath = path.join(newsFolderPath, "news.json");

        let newsData: any = undefined;
        let dataSource = "api"; // 默認為從API獲取

        if (fs.existsSync(newsFilePath)) {
            try {
                console.log(`📂 Found cached news data at ${newsFilePath}, loading from file...`);
                const cachedData = JSON.parse(fs.readFileSync(newsFilePath, "utf-8"));
                newsData = cachedData.newsData;
                dataSource = "cache";
                console.log(`✅ Successfully loaded news data from cache`);
            } catch (error) {
                console.warn(`⚠️ Failed to load cached news data:`, error);
                console.log(`🔄 Falling back to API fetch`);
            }
        }

        // 如果沒有緩存數據，從API獲取
        let saveToDataFile = false;
        if (!newsData) {
            // 獲取新聞數據
            const dataFetchStartTime = Date.now();
            console.log(`📰 Starting news data fetch for ${ticker} on ${date}`);

            // 計算往前一個月的開始日期
            const startDate = new Date(date);
            startDate.setMonth(startDate.getMonth() - 1);
            const startDateStr = startDate.toISOString().split("T")[0];

            console.log(`📰 Fetching news data for ${ticker} from ${startDateStr} to ${date}`);
            newsData = await routeToVendor("get_news", ticker, startDateStr, date, marketConfig);
            newsData = normalizeLineEndings(newsData);
            console.log(`📰 News data result (first 50 chars): ${String(newsData).slice(0, 50)}...`);

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📰 News data fetch completed in ${dataFetchDuration}ms`);
            saveToDataFile = true;
        } else {
            console.log(`📂 Using cached news data (data source: ${dataSource})`);
        }

        // 統一處理數據類型
        const processedNewsData = {
            ticker,
            date,
            timestamp: new Date().toISOString(),
            newsData: typeof newsData === "string" ? newsData : JSON.stringify(newsData),
        };

        // 檢查 newsData 是否為 CSV 格式（基於環境變數）
        const isCsvNewsData = process.env.DATA_FORMAT_NEWS === "csv";

        // 清理新聞數據以減少 token 使用量
        // 對於 CSV 數據，保持換行符以維持格式
        if (!isCsvNewsData) {
            processedNewsData.newsData = cleanJsonString(processedNewsData.newsData);
        }

        console.log(`🧹 Cleaned news data length: ${processedNewsData.newsData.length}`);

        if (saveToDataFile) {
            saveDataToFile(newsFilePath, processedNewsData, newsFolderPath);
        }

        const systemMessage = `您是一位新聞分析助理，是交易決策團隊的一員。您的分析將被市場分析助理和基本面分析助理用於綜合評估，最終由決策經理做出投資建議。

專注於新聞內容分析和市場情緒評估，提供對公司和市場的洞察。以下是 ${ticker} 的新聞數據：

新聞數據：
{newsData}

您的任務是分析新聞數據並提供以下內容：

1. **新聞摘要**：總結關鍵新聞事件，按類別組織（業績相關、產品相關、行業相關、市場相關等）
2. **情緒分析**：評估新聞的整體情緒傾向（正面、中性、負面），並提供具體百分比
3. **影響評估**：分析新聞事件對公司股價和市場表現的潛在影響
4. **趨勢洞察**：識別新聞中反映出的行業趨勢和公司發展方向
5. **風險因素**：指出新聞中提到的潛在風險和不確定性

請提供詳細且客觀的新聞分析，幫助交易決策團隊更好地理解市場情緒和新聞動態。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEWS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請基於提供的新聞數據生成新聞分析報告。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({ newsData: processedNewsData.newsData })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "news", ticker, metadata, {
            newsData: processedNewsData.newsData,
        });

        console.log(`📝 News analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ News analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};