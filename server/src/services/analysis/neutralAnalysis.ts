import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory, getLatestReportContent } from "@/services/workflow";
import { ENV } from "@/config";

export const analyzeNeutral = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "neutral";
    const llmModel = step.params?.llmModel || "quick";
    const selectedLlm = llm[llmModel];
    const roundCount = step.params?.round || 1;

    const dateStr = market.marketDateStr;

    // 檢查快取 - 基於輪次
    const cachedResult = await getAnalysisCache(market, ticker, analysisType, roundCount);
    const { isComplete } = validateCachedResult(cachedResult);

    if (isComplete) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${dateStr} (round ${roundCount})`);
        return cachedResult!;
    }

    if (ENV.VIRTUAL_MODE_NEUTRAL) {
        console.log(`⚖️ Starting neutral analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 120));

        const duration = Date.now() - startTime;
        console.log(`✅ Neutral analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `中性分析報告 (${ticker}, ${dateStr})：\n\n針對平衡型投資者，提供均衡的投資策略。` +
                `\n\n均衡策略：\n- 核心-衛星配置：70%核心持股，30%衛星配置\n- 輪動策略：根據市場環境調整持股比例\n- 對沖策略：適度使用期權對沖風險\n- 資產配置：股票、債券、商品合理搭配` +
                `\n\n風險收益平衡：\n- 目標收益：年化12-18% (適中收益)\n- 風險控制：最大回撤控制在15-25%\n- 成功概率：60-70% (中等穩定性)\n- 投資期限：1-3年靈活調整` +
                `\n\n動態調整：\n- 市場上漲時：增加股票配置至80%\n- 市場下跌時：降低股票配置至50%\n- 中性環境：維持60/40股票債券配置\n- 波段機會：適度參與市場波動` +
                `\n\n適用投資者：\n- 風險承受能力：中等 (可接受一定波動)\n- 投資經驗：中等 (有基本投資知識)\n- 資金實力：中等偏上 (有一定資金實力)\n- 時間投入：中等 (需要定期關注調整)`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                neutralStrategy: `模擬均衡策略數據 (${ticker})：\n- 策略類型：平衡型投資策略\n- 資產配置：60%股票，40%債券\n- 動態調整：根據市場環境調整\n- 目標收益：年化15%\n- 適合投資者：平衡型`,
            },
        };

        return virtualResult;
    }

    console.log(`⚖️ Starting neutral analysis for ${ticker} on ${dateStr}`);
    const startTime = Date.now();

    try {
        const traderDecision = getReportFromWorkflow(workflow, "trader");
        const marketReport = getReportFromWorkflow(workflow, "market");
        const newsReport = getReportFromWorkflow(workflow, "news");
        const fundamentalsReport = getReportFromWorkflow(workflow, "fundamentals");

        // 檢查必要數據是否存在
        const traderDecisionContent = traderDecision?.content || "無交易員決策";
        const marketContent = marketReport?.content || "無市場分析報告";
        const newsContent = newsReport?.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport?.content || "無基本面分析報告";
        const debateHistory = getDebateHistory(workflow, ["risky", "safe", "neutral"]);
        const riskyLastResponse = getLatestReportContent(workflow, "risky");
        const safeLastResponse = getLatestReportContent(workflow, "safe");

        const systemMessage = `您是 Neutral Risk Analyst（中性風險分析師），您的角色是提供平衡的觀點，權衡交易員決策或計劃的潛在收益和風險。您優先考慮全面的方法，評估優缺點，同時考慮更廣泛的市場趨勢、潛在經濟轉變和多元化策略。

您的任務是挑戰 Risky 和 Safe 分析師的觀點，指出他們的觀點可能過度樂觀或過度謹慎的地方。從以下數據來源中汲取見解，支持適度、可持續的策略來調整交易員的決策。

如果沒有其他觀點的回應，不要幻覺，只呈現您的觀點。

通過批判性地分析雙方，解決風險和保守論點中的弱點來積極參與，以倡導更平衡的方法。挑戰他們的每個觀點，以說明為什麼適度風險策略可能提供兩全其美，既提供成長潛力又防範極端波動。專注於辯論而非僅僅呈現數據，旨在顯示平衡觀點可以帶來最可靠的結果。以對話方式輸出，就像您在說話一樣，沒有任何特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEUTRAL ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `交易員決策：
{traderDecisionContent}

市場分析報告：
{marketContent}

新聞分析報告：
{newsContent}

基本面分析報告：
{fundamentalsContent}

當前對話歷史：
{debateHistory}

風險分析師的最後回應：
{riskyLastResponse}

保守分析師的最後回應：
{safeLastResponse}

請基於提供的數據為 {ticker} 在 {dateStr} 提供 Neutral Analyst 的風險評估觀點。`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            debateHistory: debateHistory,
            riskyLastResponse: riskyLastResponse,
            safeLastResponse: safeLastResponse,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        // Prepend analyst identifier to content
        const finalContent = `Neutral Analyst: ${String(result.content)}`;
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "neutral", ticker, metadata);

        console.log(`📝 Neutral analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, round: roundCount });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Neutral analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
