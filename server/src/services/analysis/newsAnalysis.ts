import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult, cleanJsonString, extractResponseMetadata, formatDateToString } from "@/utils";
import { getNewsTool, getGlobalNewsTool } from "@/services/tools";
import { getConfigValue } from "@/config";

export const analyzeNews = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "news";
    const llmModel = step.params?.llmModel || "quick";
    const selectedLlm = llm[llmModel];

    const dateStr = market.marketDateStr;

    // 檢查快取 (包含完整分析和 Early Save)
    const cachedResult = await getAnalysisCache(market, ticker, analysisType);
    const { isComplete, rawData } = validateCachedResult(cachedResult, ["companyNews", "globalNews"]);

    let companyNews: any = undefined;
    let globalNews: any = undefined;
    let existingReportId: string | undefined = undefined;

    if (isComplete) {
        // ✅ 完整的分析結果,直接返回
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${dateStr}`);
        return cachedResult!;
    } else if (rawData) {
        // ⚠️ Early Save: 重用原始數據
        console.log(`📂 Found Early Save cache for ${ticker} on ${dateStr}`);
        console.log(`📰 Reusing cached news data, will perform LLM analysis...`);
        companyNews = rawData.companyNews;
        globalNews = rawData.globalNews;
        existingReportId = cachedResult?.reportId; // 取得現有報告 ID

        // 確保 Early Save 的數據有對應的報告 ID
        if (!existingReportId) {
            console.warn(`⚠️ Early Save cache found but missing reportId for ${ticker} on ${dateStr}, will refetch data`);
            companyNews = undefined;
            globalNews = undefined;
            existingReportId = undefined;
        }
    }

    const virtualModeNews = await getConfigValue<boolean>("VIRTUAL_MODE_NEWS");
    if (virtualModeNews) {
        console.log(`📰 Starting news analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 100));

        const duration = Date.now() - startTime;
        console.log(`✅ News analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        // 生成模擬的公司新聞 JSON 數據
        const mockCompanyNews = JSON.stringify({
            feed: [
                {
                    title: `${ticker} 季度業績超預期`,
                    url: "https://example.com/news1",
                    time_published: "20251125T100000",
                    summary: "公司公布的季度財報顯示營收和利潤均超出市場預期，推動股價上漲。",
                    banner_image: "",
                    source: "財經日報",
                    overall_sentiment_label: "Bullish",
                    authors: ["財經編輯"],
                    topics: [{ topic: "earnings", relevance_score: "0.9" }],
                },
                {
                    title: `分析師上調 ${ticker} 目標價`,
                    url: "https://example.com/news2",
                    time_published: "20251124T140000",
                    summary: "多家投資銀行分析師上調目標價，看好公司未來發展前景。",
                    banner_image: "",
                    source: "投資週刊",
                    overall_sentiment_label: "Somewhat-Bullish",
                    authors: ["市場分析師"],
                    topics: [{ topic: "analyst_rating", relevance_score: "0.85" }],
                },
            ],
        });

        // 生成模擬的全球新聞 JSON 數據
        const mockGlobalNews = JSON.stringify({
            feed: [
                {
                    title: "全球經濟數據顯示復甦跡象",
                    url: "https://example.com/global1",
                    time_published: "20251125T080000",
                    summary: "最新經濟數據顯示全球經濟正在逐步復甦，市場信心增強。",
                    banner_image: "",
                    source: "國際財經",
                    overall_sentiment_label: "Bullish",
                    authors: ["經濟記者"],
                    topics: [{ topic: "economy_macro", relevance_score: "0.95" }],
                },
                {
                    title: "科技股表現強勁",
                    url: "https://example.com/global2",
                    time_published: "20251124T160000",
                    summary: "科技板塊持續領漲市場，投資者對科技股前景保持樂觀。",
                    banner_image: "",
                    source: "科技財經",
                    overall_sentiment_label: "Somewhat-Bullish",
                    authors: ["科技編輯"],
                    topics: [{ topic: "technology", relevance_score: "0.88" }],
                },
            ],
        });

        const virtualResult = {
            content:
                `新聞分析報告 (${ticker}, ${dateStr})：\n\n公司近期新聞顯示市場信心良好，預計對股價有正面影響。新聞情緒分析顯示 70% 為正面消息。` +
                `\n\n| 新聞類型 | 數量 | 情緒 |\n|----------|------|------|\n| 正面新聞 | 7 | 積極 |\n| 中性新聞 | 2 | 中立 |\n| 負面新聞 | 1 | 謹慎 |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                companyNews: mockCompanyNews,
                globalNews: mockGlobalNews,
            },
        };

        return virtualResult;
    }

    console.log(`📰 Starting news analysis for ${ticker} on ${dateStr}`);
    const startTime = Date.now();

    try {
        // 如果沒有數據（既不是完整快取，也不是 Early Save），從 API 獲取
        if (!companyNews || !globalNews) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📰 Starting data fetch for ${ticker} on ${dateStr}`);

            // 計算往前 N 天的開始日期
            const companyNewsLookbackDays = await getConfigValue<number>("COMPANY_NEWS_LOOKBACK_DAYS");
            const startDate = new Date(market.marketDate);
            startDate.setDate(startDate.getDate() - companyNewsLookbackDays);
            const startDateStr = formatDateToString(startDate);

            console.log(`📰 Fetching company news for ${ticker} from ${startDateStr} to ${dateStr}`);
            companyNews = await getNewsTool.invoke({
                query: ticker,
                start_date: startDateStr,
                end_date: dateStr,
                market: market,
            });
            console.log(`📰 Company news result (first 50 chars): ${String(companyNews).slice(0, 50)}...`);
            //logger.info(companyNews)
            //logger.info(String(companyNews))

            const globalNewsLookbackDays = await getConfigValue<number>("GLOBAL_NEWS_LOOKBACK_DAYS");
            console.log(`📰 Fetching global news for ${dateStr}, look_back: ${globalNewsLookbackDays} days, limit: 10`);
            globalNews = await getGlobalNewsTool.invoke({
                curr_date: dateStr,
                look_back_days: globalNewsLookbackDays,
                limit: 10,
                market: market,
            });
            console.log(`📰 Global news result (first 50 chars): ${String(globalNews).slice(0, 50)}...`);
            //logger.info(globalNews)
            //logger.info(String(globalNews))

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📰 Data fetch completed in ${dataFetchDuration}ms`);

            // Early Save to DB and Report File
            const partialResult = {
                content: "",
                proposal: null,
                riskLevel: null,
                metadata: {
                    duration: dataFetchDuration,
                    tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                    finishReason: "data_fetch_only",
                    avgLogprobs: 0,
                },
                rawData: {
                    companyNews: typeof companyNews === "string" ? companyNews : JSON.stringify(companyNews),
                    globalNews: typeof globalNews === "string" ? globalNews : JSON.stringify(globalNews),
                },
            };
            const earlyReportId = await saveAnalysisCache(market, ticker, analysisType, partialResult, { requestId });
            console.log(`💾 Saved raw data via Early Save (MongoDB + Local File, Report ID: ${earlyReportId})`);
            existingReportId = earlyReportId; // 保存報告 ID 以供後續更新使用
        } else {
            console.log(`📂 Using cached news data from Early Save`);
        }

        // 統一處理數據類型（只做一次檢查）
        const newsData = {
            // ticker,
            // dateStr: dateStr,
            // timestamp: new Date().toISOString(),
            companyNews: typeof companyNews === "string" ? companyNews : JSON.stringify(companyNews),
            globalNews: typeof globalNews === "string" ? globalNews : JSON.stringify(globalNews),
        };

        // 立即清理新聞數據以減少 token 使用量
        newsData.companyNews = cleanJsonString(newsData.companyNews);
        newsData.globalNews = cleanJsonString(newsData.globalNews);

        console.log(`🧹 Cleaned company news length: ${newsData.companyNews.length}`);
        console.log(`🧹 Cleaned global news length: ${newsData.globalNews.length}`);

        const systemMessage = `您是一位新聞研究員，負責分析過去一周的近期新聞和趨勢。請寫一份關於當前世界狀態的綜合報告，這些狀態與交易和宏觀經濟相關。

您的角色是從新聞數據中提取關鍵見解，提供詳細的趨勢分析。重點關注可能影響交易決策的新聞事件、市場情緒和宏觀經濟指標。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵趨勢、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEWS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `以下是 ${ticker} 的公司新聞和全球新聞數據：

公司新聞：
{companyNews}

全球新聞：
{globalNews}

請基於提供的數據生成新聞分析報告。`,
            ],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({ companyNews: newsData.companyNews, globalNews: newsData.globalNews })) as LangChainResponse;

        const finalContent = String(result.content);
        const duration = Date.now() - startTime;
        const { tokenUsage, finishReason, avgLogprobs } = extractResponseMetadata(result);
        tokenTracker.add(tokenUsage);

        const analysisResult = enrichAnalysisResult(
            finalContent,
            "news",
            ticker,
            {
                duration,
                tokenUsage,
                finishReason,
                avgLogprobs,
            },
            { companyNews: newsData.companyNews, globalNews: newsData.globalNews }
        );

        console.log(`📝 News analysis generated`);

        // 保存快取
        await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, reportId: existingReportId });

        return analysisResult;
    } catch (error) {
        console.error(`❌ News analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
