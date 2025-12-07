import { ChatPromptTemplate } from "@langchain/core/prompts";
import { routeToVendor } from "@/integrations";

import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult, cleanJsonString } from "@/utils";
import {
    getFundamentalsTool,
    getBalanceSheetTool,
    getCashflowTool,
    getIncomeStatementTool,
    getFinancialRatiosTool,
    getDividendHistoryTool,
    getEarningsSummaryTool,
    getShareBuybackTool,
} from "@/services/tools";
import { getConfigValue } from "@/config";

export const analyzeFundamentals = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "fundamentals";
    const llmModel = step.params?.llmModel || "deep";
    const selectedLlm = llm[llmModel];

    const dateStr = market.marketDateStr;

    // 檢查快取 (包含完整分析和 Early Save)
    const cachedResult = await getAnalysisCache(market, ticker, analysisType);
    const { isComplete, rawData } = validateCachedResult(cachedResult, ["fundamentals", "balanceSheet", "cashflow", "incomeStatement"]);

    let fundamentals: any = undefined;
    let balanceSheet: any = undefined;
    let cashflow: any = undefined;
    let incomeStatement: any = undefined;
    let financialRatios: any = undefined;
    let dividendHistory: any = undefined;
    let earningsSummary: any = undefined;
    let shareBuyback: any = undefined;
    let existingReportId: string | undefined = undefined;

    if (isComplete) {
        // ✅ 完整的分析結果,直接返回
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${dateStr}`);
        return cachedResult!;
    } else if (rawData) {
        // ⚠️ Early Save: 重用原始數據
        console.log(`📂 Found Early Save cache for ${ticker} on ${dateStr}`);
        console.log(`📊 Reusing cached fundamentals data, will perform LLM analysis...`);
        fundamentals = rawData.fundamentals;
        balanceSheet = rawData.balanceSheet;
        cashflow = rawData.cashflow;
        incomeStatement = rawData.incomeStatement;
        financialRatios = rawData.financialRatios;
        dividendHistory = rawData.dividendHistory;
        earningsSummary = rawData.earningsSummary;
        shareBuyback = rawData.shareBuyback;
        existingReportId = cachedResult?.reportId; // 取得現有報告 ID

        // 確保 Early Save 的數據有對應的報告 ID
        if (!existingReportId) {
            console.warn(`⚠️ Early Save cache found but missing reportId for ${ticker} on ${dateStr}, will refetch data`);
            fundamentals = undefined;
            balanceSheet = undefined;
            cashflow = undefined;
            incomeStatement = undefined;
            financialRatios = undefined;
            dividendHistory = undefined;
            earningsSummary = undefined;
            shareBuyback = undefined;
            existingReportId = undefined;
        }
    }

    const virtualModeFundamentals = await getConfigValue<boolean>("VIRTUAL_MODE_FUNDAMENTALS");
    if (virtualModeFundamentals) {
        console.log(`📊 Starting fundamentals analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 250));

        const duration = Date.now() - startTime;
        console.log(`✅ Fundamentals analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);
        //throw new Error("Failed to fetch fundamentals data");

        return {
            content:
                `基本面分析報告 (${ticker}, ${dateStr})：\n\n公司基本面分析顯示財務狀況健康，盈利能力穩定。主要指標表現良好，估值處於合理區間。` +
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

    console.log(`📊 Starting fundamentals analysis for ${ticker} (${market.config.type}) on ${dateStr}`);
    const startTime = Date.now();

    try {
        // 如果沒有數據（既不是完整快取，也不是 Early Save），從 API 獲取
        if (!fundamentals || !balanceSheet || !cashflow || !incomeStatement) {
            // 預先獲取所有需要的數據
            const dataFetchStartTime = Date.now();
            console.log(`📊 Starting data fetch for ${ticker}`);

            console.log(`📊 Fetching fundamentals for ${ticker}`);
            fundamentals = await getFundamentalsTool.invoke({
                ticker: ticker,
                market: market,
            });
            console.log(`📊 Fundamentals result (first 50 chars): ${String(fundamentals).slice(0, 50)}...`);

            console.log(`📊 Fetching balance sheet for ${ticker}`);
            balanceSheet = await getBalanceSheetTool.invoke({
                ticker: ticker,
                market: market,
            });
            console.log(`📊 Balance sheet result (first 50 chars): ${String(balanceSheet).slice(0, 50)}...`);

            console.log(`📊 Fetching cash flow for ${ticker}`);
            cashflow = await getCashflowTool.invoke({
                ticker: ticker,
                market: market,
            });
            console.log(`📊 Cash flow result (first 50 chars): ${String(cashflow).slice(0, 50)}...`);

            console.log(`📊 Fetching income statement for ${ticker}`);
            incomeStatement = await getIncomeStatementTool.invoke({
                ticker: ticker,
                market: market,
            });
            console.log(`📊 Income statement result (first 50 chars): ${String(incomeStatement).slice(0, 50)}...`);

            // Fetch advanced data for HK market
            if (market.config.type === "HK") {
                console.log(`📊 Fetching advanced data for HK stock ${ticker}...`);
                try {
                    // 序列執行以減少記憶體使用 (每次只啟動 1 個 Playwright 實例)
                    // 如果未來成本允許,可以改回並行執行以提升速度

                    // 並行版本 (需要更多記憶體,但速度快 3-4 倍):
                    // const [ratios, dividends, earnings, buybacks] = await Promise.all([
                    //     getFinancialRatiosTool.invoke({ ticker, market }),
                    //     getDividendHistoryTool.invoke({ ticker, market }),
                    //     getEarningsSummaryTool.invoke({ ticker, market }),
                    //     getShareBuybackTool.invoke({ ticker, market }),
                    // ]);

                    // 序列版本 (記憶體友善):
                    const ratios = await getFinancialRatiosTool.invoke({ ticker, market });
                    const dividends = await getDividendHistoryTool.invoke({ ticker, market });
                    const earnings = await getEarningsSummaryTool.invoke({ ticker, market });
                    const buybacks = await getShareBuybackTool.invoke({ ticker, market });

                    financialRatios = ratios;
                    dividendHistory = dividends;
                    earningsSummary = earnings;
                    shareBuyback = buybacks;
                    console.log(`✅ Advanced data fetched for ${ticker}`);
                } catch (e) {
                    console.warn(`⚠️ Failed to fetch some advanced data for ${ticker}:`, e);
                }
            }

            const dataFetchDuration = Date.now() - dataFetchStartTime;
            console.log(`📊 Data fetch completed in ${dataFetchDuration}ms`);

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
                    fundamentals: typeof fundamentals === "string" ? fundamentals : JSON.stringify(fundamentals ?? null),
                    balanceSheet: typeof balanceSheet === "string" ? balanceSheet : JSON.stringify(balanceSheet ?? null),
                    cashflow: typeof cashflow === "string" ? cashflow : JSON.stringify(cashflow ?? null),
                    incomeStatement: typeof incomeStatement === "string" ? incomeStatement : JSON.stringify(incomeStatement ?? null),
                    financialRatios: typeof financialRatios === "string" ? financialRatios : JSON.stringify(financialRatios ?? null),
                    dividendHistory: typeof dividendHistory === "string" ? dividendHistory : JSON.stringify(dividendHistory ?? null),
                    earningsSummary: typeof earningsSummary === "string" ? earningsSummary : JSON.stringify(earningsSummary ?? null),
                    shareBuyback: typeof shareBuyback === "string" ? shareBuyback : JSON.stringify(shareBuyback ?? null),
                },
            };
            const earlyReportId = await saveAnalysisCache(market, ticker, analysisType, partialResult, { requestId });
            console.log(`💾 Saved raw data via Early Save (MongoDB + Local File, Report ID: ${earlyReportId})`);
            existingReportId = earlyReportId; // 保存報告 ID 以供後續更新使用
        } else {
            console.log(`📂 Using cached fundamentals data from Early Save`);
        }

        // 統一處理數據類型（只做一次檢查）
        const fundamentalsData = {
            // ticker,
            // dateStr: dateStr,
            fundamentals: typeof fundamentals === "string" ? fundamentals : JSON.stringify(fundamentals ?? null),
            balanceSheet: typeof balanceSheet === "string" ? balanceSheet : JSON.stringify(balanceSheet ?? null),
            cashflow: typeof cashflow === "string" ? cashflow : JSON.stringify(cashflow ?? null),
            incomeStatement: typeof incomeStatement === "string" ? incomeStatement : JSON.stringify(incomeStatement ?? null),
            financialRatios: typeof financialRatios === "string" ? financialRatios : JSON.stringify(financialRatios ?? null),
            dividendHistory: typeof dividendHistory === "string" ? dividendHistory : JSON.stringify(dividendHistory ?? null),
            earningsSummary: typeof earningsSummary === "string" ? earningsSummary : JSON.stringify(earningsSummary ?? null),
            shareBuyback: typeof shareBuyback === "string" ? shareBuyback : JSON.stringify(shareBuyback ?? null),
        };

        // 立即清理基本面數據以減少 token 使用量
        fundamentalsData.fundamentals = cleanJsonString(fundamentalsData.fundamentals);
        fundamentalsData.balanceSheet = cleanJsonString(fundamentalsData.balanceSheet);
        fundamentalsData.cashflow = cleanJsonString(fundamentalsData.cashflow);
        fundamentalsData.incomeStatement = cleanJsonString(fundamentalsData.incomeStatement);
        fundamentalsData.financialRatios = cleanJsonString(fundamentalsData.financialRatios);
        fundamentalsData.dividendHistory = cleanJsonString(fundamentalsData.dividendHistory);
        fundamentalsData.earningsSummary = cleanJsonString(fundamentalsData.earningsSummary);
        fundamentalsData.shareBuyback = cleanJsonString(fundamentalsData.shareBuyback);

        console.log(`🧹 Cleaned fundamentals data lengths:`);
        console.log(`   Fundamentals: ${fundamentalsData.fundamentals.length}`);
        console.log(`   Balance sheet: ${fundamentalsData.balanceSheet.length}`);
        console.log(`   Cash flow: ${fundamentalsData.cashflow.length}`);
        console.log(`   Income statement: ${fundamentalsData.incomeStatement.length}`);

        const systemMessage = `您是一位研究員，負責分析${
            market.config.category === "stock" ? "一家公司的基本面信息" : market.config.category === "commodity" ? "一種商品的基本面信息" : "一種加密貨幣的基本面信息"
        }。請寫一份關於${market.config.category === "stock" ? "公司" : market.config.category === "commodity" ? "商品" : "加密貨幣"}基本面信息的綜合報告，例如財務文件、${
            market.config.category === "stock" ? "公司概況" : market.config.category === "commodity" ? "供應需求動態" : "區塊鏈技術和採用情況"
        }、基本${market.config.category === "stock" ? "公司" : market.config.category === "commodity" ? "商品" : "加密貨幣"}財務和${
            market.config.category === "stock" ? "公司" : market.config.category === "commodity" ? "商品" : "加密貨幣"
        }財務歷史，以獲得${market.config.category === "stock" ? "公司" : market.config.category === "commodity" ? "商品" : "加密貨幣"}基本面信息的完整視圖來為交易者提供信息。

您的角色是從財務數據中提取關鍵見解，提供詳細的基本面分析。重點關注財務健康狀況、盈利能力、成長趨勢和風險因素。確保包含盡可能多的細節。不要簡單陳述趨勢是混合的，提供詳細且細粒度的分析和見解，可能幫助交易者做出決定。確保在報告結尾提供一個簡潔的總結，包含關鍵財務指標、風險評估和交易建議。

**輸出格式要求**：
必須在分析結尾使用以下格式：
FUNDAMENTALS ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `以下是 ${ticker} 在 ${dateStr} 的基本面數據：

基本面數據：
{fundamentals}

${market.config.category === "stock" ? "資產負債表：" : market.config.category === "commodity" ? "供應數據：" : "網路統計："}
{balanceSheet}

${market.config.category === "stock" ? "現金流量表：" : market.config.category === "commodity" ? "需求數據：" : "交易數據："}
{cashflow}

${market.config.category === "stock" ? "損益表：" : market.config.category === "commodity" ? "價格歷史：" : "市值數據："}
{incomeStatement}

${
    market.config.type === "HK"
        ? `
財務比率：
{financialRatios}

派息紀錄：
{dividendHistory}

盈利摘要：
{earningsSummary}

回購紀錄：
{shareBuyback}
`
        : ""
}

請基於提供的財務數據生成基本面分析報告。`,
            ],
        ]);

        // 一次性生成報告（不需要工具調用）
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            fundamentals: fundamentalsData.fundamentals,
            balanceSheet: fundamentalsData.balanceSheet,
            cashflow: fundamentalsData.cashflow,
            incomeStatement: fundamentalsData.incomeStatement,
            financialRatios: fundamentalsData.financialRatios || "",
            dividendHistory: fundamentalsData.dividendHistory || "",
            earningsSummary: fundamentalsData.earningsSummary || "",
            shareBuyback: fundamentalsData.shareBuyback || "",
        })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "fundamentals", ticker, metadata, {
            fundamentals: fundamentalsData.fundamentals,
            balanceSheet: fundamentalsData.balanceSheet,
            cashflow: fundamentalsData.cashflow,
            incomeStatement: fundamentalsData.incomeStatement,
            financialRatios: fundamentalsData.financialRatios,
            dividendHistory: fundamentalsData.dividendHistory,
            earningsSummary: fundamentalsData.earningsSummary,
            shareBuyback: fundamentalsData.shareBuyback,
        });

        console.log(`📝 Fundamentals analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, reportId: existingReportId });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Fundamentals analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
