import * as path from "path";
import * as fs from "fs";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { routeToVendor } from "@/integrations";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getCachedAnalysis, saveDataToFile, createAnalysisMetadata, enrichAnalysisResult, normalizeLineEndings, cleanJsonString } from "@/utils";
import { saveReportDual } from "@/services/workflow";
import { getNewsTool, getGlobalNewsTool } from "@/services/tools";
import { ENV } from "@/config";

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

    if (ENV.VIRTUAL_MODE_NEWS) {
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

        let companyNews: any;
        let globalNews: any;
        let dataSource = "api"; // 默認為從API獲取

        if (fs.existsSync(newsFilePath)) {
            try {
                console.log(`📂 Found cached news data at ${newsFilePath}, loading from file...`);
                const cachedData = JSON.parse(fs.readFileSync(newsFilePath, "utf-8"));
                companyNews = cachedData.companyNews;
                globalNews = cachedData.globalNews;
                dataSource = "cache";
                console.log(`✅ Successfully loaded news data from cache`);
            } catch (error) {
                console.warn(`⚠️ Failed to load cached news data:`, error);
                console.log(`🔄 Falling back to API fetch`);
            }
        }

        // 如果沒有緩存數據，從API獲取
        let saveToDataFile = false;
        if (!companyNews || !globalNews) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📰 Starting data fetch for ${ticker} on ${date}`);

            // 計算往前一周的開始日期
            const startDate = new Date(date);
            startDate.setDate(startDate.getDate() - 7);
            const startDateStr = startDate.toISOString().split("T")[0];

            console.log(`📰 Fetching company news for ${ticker} from ${startDateStr} to ${date}`);
            companyNews = await getNewsTool.invoke({
                query: ticker,
                start_date: startDateStr,
                end_date: date,
                marketConfig: marketConfig,
            });
            console.log(`📰 Company news result (first 50 chars): ${String(companyNews).slice(0, 50)}...`);

            console.log(`📰 Fetching global news for ${date}, look_back: 7 days, limit: 10`);
            globalNews = await getGlobalNewsTool.invoke({
                curr_date: date,
                look_back_days: 7,
                limit: 10,
            });
            console.log(`📰 Global news result (first 50 chars): ${String(globalNews).slice(0, 50)}...`);

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📰 Data fetch completed in ${dataFetchDuration}ms`);
            saveToDataFile = true;
        } else {
            console.log(`📂 Using cached news data (data source: ${dataSource})`);
        }

        // 統一處理數據類型（只做一次檢查）
        const newsData = {
            ticker,
            date,
            timestamp: new Date().toISOString(),
            companyNews: typeof companyNews === "string" ? companyNews : JSON.stringify(companyNews),
            globalNews: typeof globalNews === "string" ? globalNews : JSON.stringify(globalNews),
        };

        // 立即清理新聞數據以減少 token 使用量
        newsData.companyNews = cleanJsonString(newsData.companyNews);
        newsData.globalNews = cleanJsonString(newsData.globalNews);

        console.log(`🧹 Cleaned company news length: ${newsData.companyNews.length}`);
        console.log(`🧹 Cleaned global news length: ${newsData.globalNews.length}`);

        if (saveToDataFile) {
            saveDataToFile(newsFilePath, newsData, newsFolderPath);
        }

        const systemMessage = `您是一位新聞研究員，負責分析過去一周的近期新聞和趨勢。請寫一份關於當前世界狀態的綜合報告，這些狀態與交易和宏觀經濟相關。以下是 ${ticker} 的公司新聞和全球新聞數據：

公司新聞：
{companyNews}

全球新聞：
{globalNews}

您的角色是從新聞數據中提取關鍵見解，提供詳細的趨勢分析。重點關注可能影響交易決策的新聞事件、市場情緒和宏觀經濟指標。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵趨勢、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEWS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請基於提供的新聞數據生成新聞分析報告。"],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({ companyNews: newsData.companyNews, globalNews: newsData.globalNews })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "news", ticker, metadata, {
            companyNews: newsData.companyNews,
            globalNews: newsData.globalNews,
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