import { ChatPromptTemplate } from "@langchain/core/prompts";
import { getStockDataTool, getIndicatorsTool } from "@/services/tools";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse, MarketContext } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult, normalizeLineEndings, cleanJsonString, formatDateToString } from "@/utils";
import { getConfigValue } from "@/config";

export const analyzeMarket = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "market";
    const llmModel = step.params?.llmModel || "quick";
    const selectedLlm = llm[llmModel];

    const dateStr = market.marketDateStr;

    // 檢查快取 (包含完整分析和 Early Save)
    const cachedResult = await getAnalysisCache(market, ticker, analysisType);
    const { isComplete, rawData } = validateCachedResult(cachedResult, ["stockData", "indicators"]);

    let stockData: any = undefined;
    let indicators: string | undefined = undefined;
    let existingReportId: string | undefined = undefined;

    if (isComplete) {
        // ✅ 完整的分析結果,直接返回
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${dateStr}`);
        return cachedResult!;
    } else if (rawData) {
        // ⚠️ Early Save: 重用原始數據
        console.log(`📂 Found Early Save cache for ${ticker} on ${dateStr}`);
        console.log(`📊 Reusing cached raw data, will perform LLM analysis...`);
        stockData = rawData.stockData;
        indicators = rawData.indicators;
        existingReportId = cachedResult?.reportId; // 取得現有報告 ID

        // 確保 Early Save 的數據有對應的報告 ID
        if (!existingReportId) {
            console.warn(`⚠️ Early Save cache found but missing reportId for ${ticker} on ${dateStr}, will refetch data`);
            stockData = undefined;
            indicators = undefined;
            existingReportId = undefined;
        }
    }

    const virtualModeMarket = await getConfigValue<boolean>("VIRTUAL_MODE_MARKET");
    if (virtualModeMarket) {
        console.log(`📈 Starting market analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Market analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        //throw new Error("Failed to fetch market data");
        // 生成模擬的 CSV 股票數據
        const mockStockData = `timestamp,open,high,low,close,volume
2025-11-20,150.00,152.50,149.00,151.20,1000000
2025-11-21,151.20,153.00,150.50,152.80,1100000
2025-11-22,152.80,154.50,152.00,153.50,1050000
2025-11-23,153.50,155.00,153.00,154.20,1200000
2025-11-24,154.20,156.00,153.50,155.50,1150000
2025-11-25,155.50,157.00,155.00,156.20,1300000`;

        // 生成模擬的技術指標 JSON 數據
        const mockIndicators = JSON.stringify({
            ema: [
                { timestamp: "2025-11-20", value: 150.5 },
                { timestamp: "2025-11-21", value: 151.8 },
                { timestamp: "2025-11-22", value: 152.9 },
                { timestamp: "2025-11-23", value: 153.7 },
                { timestamp: "2025-11-24", value: 154.6 },
                { timestamp: "2025-11-25", value: 155.4 },
            ],
            sma: [
                { timestamp: "2025-11-20", value: 150.0 },
                { timestamp: "2025-11-21", value: 151.0 },
                { timestamp: "2025-11-22", value: 152.0 },
                { timestamp: "2025-11-23", value: 153.0 },
                { timestamp: "2025-11-24", value: 154.0 },
                { timestamp: "2025-11-25", value: 155.0 },
            ],
            rsi: [
                { timestamp: "2025-11-20", value: 60 },
                { timestamp: "2025-11-21", value: 62 },
                { timestamp: "2025-11-22", value: 64 },
                { timestamp: "2025-11-23", value: 65 },
                { timestamp: "2025-11-24", value: 66 },
                { timestamp: "2025-11-25", value: 65 },
            ],
            atr: [
                { timestamp: "2025-11-20", value: 2.5 },
                { timestamp: "2025-11-21", value: 2.3 },
                { timestamp: "2025-11-22", value: 2.4 },
                { timestamp: "2025-11-23", value: 2.2 },
                { timestamp: "2025-11-24", value: 2.3 },
                { timestamp: "2025-11-25", value: 2.1 },
            ],
            bollinger: {
                upper: [
                    { timestamp: "2025-11-20", value: 155.0 },
                    { timestamp: "2025-11-21", value: 156.0 },
                    { timestamp: "2025-11-22", value: 157.0 },
                    { timestamp: "2025-11-23", value: 158.0 },
                    { timestamp: "2025-11-24", value: 159.0 },
                    { timestamp: "2025-11-25", value: 160.0 },
                ],
                middle: [
                    { timestamp: "2025-11-20", value: 150.0 },
                    { timestamp: "2025-11-21", value: 151.0 },
                    { timestamp: "2025-11-22", value: 152.0 },
                    { timestamp: "2025-11-23", value: 153.0 },
                    { timestamp: "2025-11-24", value: 154.0 },
                    { timestamp: "2025-11-25", value: 155.0 },
                ],
                lower: [
                    { timestamp: "2025-11-20", value: 145.0 },
                    { timestamp: "2025-11-21", value: 146.0 },
                    { timestamp: "2025-11-22", value: 147.0 },
                    { timestamp: "2025-11-23", value: 148.0 },
                    { timestamp: "2025-11-24", value: 149.0 },
                    { timestamp: "2025-11-25", value: 150.0 },
                ],
            },
        });

        const virtualResult = {
            content:
                `市場分析報告 (${ticker}, ${dateStr})：\n\n技術指標顯示市場趨勢向上，RSI 指標顯示適度買入信號。移動平均線呈現金叉形態，預計短期內有上漲機會。` +
                `\n\n| 指標 | 值 | 分析 |\n|------|-----|------|\n| RSI | 65 | 適度買入 |\n| MACD | 上升 | 動能增強 |\n| 移動平均 | 金叉 | 趨勢向上 |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                stockData: mockStockData,
                indicators: mockIndicators,
            },
        };

        return virtualResult;
    }

    console.log(`📈 Starting market analysis for ${ticker} (${market.config.type}) on ${dateStr}`);
    const startTime = Date.now();

    try {
        // 檢查 stockData 是否為 CSV 格式（基於環境變數）
        const dataFormatStock = await getConfigValue<string>("DATA_FORMAT_STOCK");
        const dataFormatIndicator = await getConfigValue<string>("DATA_FORMAT_INDICATOR");
        const isCsvStockData = dataFormatStock === "csv";
        const isCsvIndicatorData = dataFormatIndicator === "csv";

        // 如果沒有數據（既不是完整快取，也不是 Early Save），從 API 獲取
        if (!stockData || !indicators) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📊 Starting data fetch for ${ticker} on ${dateStr}`);

            // 計算往前 N 個月的開始日期
            const marketDataLookbackMonths = await getConfigValue<number>("MARKET_DATA_LOOKBACK_MONTHS");
            const startDate = new Date(market.marketDate);
            startDate.setMonth(startDate.getMonth() - marketDataLookbackMonths);
            const startDateStr = formatDateToString(startDate);

            // 精準計算實際的天數差（考慮月份天數變化）
            const lookBackDays = Math.floor((market.marketDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

            console.log(`📊 Calculated look_back_days: ${lookBackDays} (based on ${marketDataLookbackMonths} months)`);

            console.log(`📊 Fetching stock data for ${ticker} from ${startDateStr} to ${dateStr}`);
            stockData = await getStockDataTool.invoke({
                symbol: ticker,
                start_date: startDateStr,
                end_date: dateStr,
                market: market,
            });
            // stockData = typeof stockData === "string" ? normalizeLineEndings(stockData) : stockData;
            console.log(`📊 Stock data result (first 50 chars): ${String(stockData).slice(0, 50)}...`);

            console.log(`📊 Fetching technical indicators for ${ticker}`);
            // 解析指標列表並並行獲取
            // 輔助函數：獲取單個指標
            const fetchIndicator = async (indicator: string, ticker: string, date: string, lookBackDays: number, market: MarketContext) => {
                const trimmedIndicator = indicator.trim();
                console.log(`📊 Fetching indicator: ${trimmedIndicator}`);
                try {
                    const result = await getIndicatorsTool.invoke({
                        symbol: ticker,
                        indicator: trimmedIndicator,
                        curr_date: date,
                        look_back_days: lookBackDays,
                        market: market,
                    });
                    console.log(`✅ Fetched indicator: ${trimmedIndicator}`);
                    return result;
                } catch (error) {
                    console.error(`❌ Failed to fetch indicator ${trimmedIndicator}:`, error);
                    // return `Error fetching ${trimmedIndicator}: ${error}`;
                    throw Error(`Error fetching ${trimmedIndicator}: ${error}`);
                }
            };

            // 分離指標列表:普通指標並行,需要順序執行的指標 (如 BBANDS, MACD 等)
            // 根據市場類別調整指標列表
            let normalIndicators: string[];
            let sequentialIndicators: string[];

            if (market.config.category === "stock") {
                // 股票市場指標
                //normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "macd", "macds", "macdh", "rsi", "atr", "vwma"];
                normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "rsi", "atr", "vwma"];
                // normalIndicators = [];
                sequentialIndicators = ["boll", "boll_ub", "boll_lb", "macd", "macds", "macdh"];
                // sequentialIndicators = [];
            } else if (market.config.category === "commodity") {
                // 商品市場指標 - 可能更關注波動性和趨勢
                normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "rsi", "atr", "vwma"];
                sequentialIndicators = ["boll", "boll_ub", "boll_lb", "macd", "macds", "macdh"];
            } else if (market.config.category === "crypto") {
                // 加密貨幣市場指標 - 可能更關注波動性和成交量
                normalIndicators = ["close_50_sma", "close_10_ema", "rsi", "atr", "vwma"];
                sequentialIndicators = ["boll", "boll_ub", "boll_lb", "macd", "macds", "macdh"];
            } else {
                // 默認使用股票指標
                normalIndicators = ["close_50_sma", "close_200_sma", "close_10_ema", "rsi", "atr", "vwma"];
                sequentialIndicators = ["boll", "boll_ub", "boll_lb", "macd", "macds", "macdh"];
            }

            // 動態生成指標列表,基於 normalIndicators 和 sequentialIndicators 的順序
            const indicatorList = [...normalIndicators, ...sequentialIndicators];

            // 1. 先並行執行普通指標並等待完成
            const normalPromises = normalIndicators.map((indicator) => fetchIndicator(indicator, ticker, dateStr, lookBackDays, market));
            const indicatorResults = await Promise.all(normalPromises);
            console.log(`✅ Completed fetching ${normalIndicators.length} normal indicators`);

            // 2. 再順序執行需要順序執行的指標 (實際上只調用一次,但返回多個結果)
            const sequentialResults = [];
            for (const indicator of sequentialIndicators) {
                const result = await fetchIndicator(indicator, ticker, dateStr, lookBackDays, market);
                sequentialResults.push(result);
            }
            console.log(`✅ Completed fetching ${sequentialIndicators.length} sequential indicators`);

            // 3. 合併所有結果
            indicatorResults.push(...sequentialResults);

            // 檢查 indicators 是否為 CSV 格式(基於環境變數)
            // const isCsvIndicatorData = ENV.DATA_FORMAT_INDICATOR === "csv";
            // console.info("isCsvIndicatorData", isCsvIndicatorData, ENV.DATA_FORMAT_INDICATOR);

            indicators = indicatorResults
                .map((result, index) => {
                    const processedResult = typeof result === "string" ? result : JSON.stringify(result);
                    return `${indicatorList[index].trim()}:\n${isCsvIndicatorData ? processedResult : cleanJsonString(processedResult)}`;
                })
                .join("\n\n---\n\n");
            //indicators = normalizeLineEndings(indicators);

            console.log(`📊 Technical indicators fetched for ${indicatorList.length} indicators`);
            console.log(`📊 Indicators preview (first 100 chars): ${indicators.slice(0, 100)}...`);

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📊 Data fetch completed in ${dataFetchDuration}ms`);

            stockData = typeof stockData === "string" ? normalizeLineEndings(stockData) : JSON.stringify(stockData);
            indicators = typeof indicators === "string" ? normalizeLineEndings(indicators) : indicators;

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
                    stockData, //: typeof stockData === "string" ? normalizeLineEndings(stockData) : JSON.stringify(stockData),
                    indicators, //: typeof indicators === "string" ? indicators : indicators,
                },
            };
            const earlyReportId = await saveAnalysisCache(market, ticker, analysisType, partialResult, { requestId });
            console.log(`💾 Saved raw data via Early Save (MongoDB + Local File, Report ID: ${earlyReportId})`);
            existingReportId = earlyReportId; // 保存報告 ID 以供後續更新使用
        } else {
            console.log(`📂 Using cached raw data from Early Save`);
        }

        // 統一處理數據類型（只做一次檢查）
        const marketData = {
            // ticker,
            // dateStr: dateStr,
            // timestamp: new Date().toISOString(),
            stockData, //: typeof stockData === "string" ? stockData : JSON.stringify(stockData),
            indicators, //: typeof indicators === "string" ? indicators : indicators,
        };

        // 立即清理市場數據以減少 token 使用量
        // 對於 CSV 數據，保持換行符以維持格式
        if (!isCsvStockData) {
            marketData.stockData = cleanJsonString(marketData.stockData);
        }
        // if (!isCsvIndicatorData) {
        //     marketData.indicators = cleanJsonString(marketData.indicators);
        // }

        console.log(`🧹 Cleaned stock data length: ${marketData.stockData.length}`);
        console.log(`🧹 Cleaned indicators length: ${marketData.indicators.length}`);

        const systemMessage = `您是一位市場分析助理，是交易決策團隊的一員。您的市場分析報告將被新聞分析助理和基本面分析助理用於綜合評估，最終由決策經理做出投資建議。

專注於技術指標和市場趨勢分析，提供詳細的市場洞察。

您的角色是從以下列表中為給定的市場狀況或交易策略選擇**最相關的指標**。目標是選擇最多**8個指標**，提供互補見解而不重複。類別和每個類別的指標如下：

移動平均線：
- close_50_sma：50 SMA：中期趨勢指標。用法：識別趨勢方向，並作為動態支撐阻力。提示：它滯後價格；與較快指標結合以獲得及時信號。
- close_200_sma：200 SMA：長期趨勢基準。用法：確認整體市場趨勢，並識別金叉/死叉設置。提示：它反應緩慢；最適合戰略趨勢確認而非頻繁交易入場。
- close_10_ema：10 EMA：響應靈敏的短期平均。用法：捕捉動量快速轉移和潛在入場點。提示：在波段市場中容易受噪音影響；與較長平均線結合以過濾假信號。

MACD 相關：
- macd：MACD：通過 EMA 差異計算動量。用法：尋找交叉和背離作為趨勢變化信號。提示：在低波動或橫盤市場中與其他指標確認。
- macds：MACD 信號：MACD 線的 EMA 平滑。用法：與 MACD 線交叉以觸發交易。提示：應作為更廣泛策略的一部分以避免假陽性。
- macdh：MACD 直方圖：顯示 MACD 線與其信號之間的差距。用法：視覺化動量強度和及早發現背離。提示：可能波動；在大波動市場中補充額外過濾器。

動量指標：
- rsi：RSI：測量動量以標記超買超賣狀況。用法：應用 70/30 閾值，並觀察背離以信號反轉。提示：在強趨勢中，RSI 可能保持極端；始終與趨勢分析交叉檢查。

波動性指標：
- boll：布林帶中間：20 SMA 作為布林帶基礎。用法：作為價格變動的動態基準。提示：與上、下帶結合以有效發現突破或反轉。
- boll_ub：布林帶上帶：通常在中間線上方 2 個標準差。用法：信號潛在超買狀況和突破區。提示：用其他工具確認信號；價格可能在強趨勢中騎乘帶子。
- boll_lb：布林帶下帶：通常在中間線下方 2 個標準差。用法：指示潛在超賣狀況。提示：使用額外分析以避免假反轉信號。
- atr：ATR：平均真實範圍以測量波動性。用法：根據當前市場波動性設置止損水平和調整倉位大小。提示：它是反應性測量，因此作為更廣泛風險管理策略的一部分使用。

基於成交量的指標：
- vwma：VWMA：按成交量加權的移動平均。用法：通過整合價格行為與成交量數據確認趨勢。提示：注意成交量峰值可能導致結果偏差；與其他成交量分析結合使用。

- 選擇提供多樣且互補信息的指標。避免冗餘（例如，不要同時選擇 rsi 和 stochrsi）。並簡要解釋為什麼它們適合給定的市場背景。寫一個非常詳細且細緻的趨勢報告。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵趨勢、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
MARKET ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `以下是 ${ticker} 的${market.config.category === "stock" ? "股票" : market.config.category === "commodity" ? "商品" : "加密貨幣"}數據和技術指標數據：

${market.config.category === "stock" ? "股票" : market.config.category === "commodity" ? "商品" : "加密貨幣"}數據：
{stockData}

技術指標數據：
{indicators}

請基於提供的數據生成市場分析報告。`,
            ],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({ stockData: marketData.stockData, indicators: marketData.indicators })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "market", ticker, metadata, {
            stockData: marketData.stockData,
            indicators: marketData.indicators,
        });

        console.log(`📝 Market analysis generated using pre-fetched data`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, reportId: existingReportId });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Market analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
