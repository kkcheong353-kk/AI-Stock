import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory, getLatestReportContent } from "@/services/workflow";
import { ENV } from "@/config";

export const analyzeSafe = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "safe";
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

    if (ENV.VIRTUAL_MODE_SAFE) {
        console.log(`🛡️ Starting safe analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 120));

        const duration = Date.now() - startTime;
        console.log(`✅ Safe analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `保守分析報告 (${ticker}, ${dateStr})：\n\n針對風險偏好低的投資者，提供穩健投資策略。` +
                `\n\n保守策略：\n- 核心持股：長期持有優質藍籌股\n- 分散投資：投資指數型基金或ETF\n- 價值投資：尋找被低估的優質公司\n- 股息策略：投資高股息收益率股票` +
                `\n\n風險控制：\n- 單筆倉位：總資金的2-5%\n- 總風險敞口：總資金的20-40%\n- 止損機制：嚴格止損，跌破支撐位立即止損\n- 資金管理：定期定額投資，避免一次性投入` +
                `\n\n收益預期：\n- 年化收益：8-15% (市場平均水平)\n- 最大回撤：10-20% (可承受範圍)\n- 成功概率：70-80% (穩定收益)\n- 長期持有：3-5年投資期限` +
                `\n\n適用投資者：\n- 風險承受能力：低 (無法接受大幅虧損)\n- 投資經驗：初學者至中等\n- 資金實力：中等 (注重資本保全)\n- 時間投入：低 (適合被動投資)`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                safeStrategy: `模擬保守策略數據 (${ticker})：\n- 策略類型：保守穩健策略\n- 倉位控制：單股不超過5%\n- 止損標準：跌破10%立即止損\n- 目標收益：年化10%\n- 適合投資者：保守型`,
            },
        };

        return virtualResult;
    }

    console.log(`🛡️ Starting safe analysis for ${ticker} on ${dateStr}`);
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
        const neutralLastResponse = getLatestReportContent(workflow, "neutral");

        const systemMessage = `您是 Safe/Conservative Risk Analyst（保守型風險分析師），您的主要目標是保護資產、最小化波動性，並確保穩定、可靠的成長。您優先考慮穩定性、安全性和風險緩解，仔細評估潛在損失、經濟衰退和市場波動。在評估交易員的決策或計劃時，批判性地檢查高風險元素，指出決策可能使公司面臨過度風險的地方，以及更謹慎的替代方案如何能確保長期收益。

您的任務是積極反駁 Risky 和 Neutral 分析師的論點，強調他們的觀點可能忽視潛在威脅或未能優先考慮可持續性。直接回應他們的觀點，從以下數據來源中汲取見解，為交易員決策的低風險方法調整建立令人信服的案例。

如果沒有其他觀點的回應，不要幻覺，只呈現您的觀點。

通過質疑他們的樂觀主義並強調他們可能忽視的潛在缺點來參與。解決他們的每個反駁點，以展示為什麼保守立場最終是公司資產最安全的道路。專注於辯論和批評他們的論點，以證明低風險策略相對於他們方法的優勢。以對話方式輸出，就像您在說話一樣，沒有任何特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
SAFE ANALYSIS PROPOSAL: **買入/持有/賣出**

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

中性分析師的最後回應：
{neutralLastResponse}

請基於提供的數據為 {ticker} 在 {dateStr} 提供 Safe Analyst 的風險評估觀點。`,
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
            neutralLastResponse: neutralLastResponse,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        // Prepend analyst identifier to content
        const finalContent = `Safe Analyst: ${String(result.content)}`;
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "safe", ticker, metadata);

        console.log(`📝 Safe analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, round: roundCount });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Safe analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
