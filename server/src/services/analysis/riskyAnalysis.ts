import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory, getLatestReportContent } from "@/services/workflow";
import { ENV } from "@/config";

export const analyzeRisky = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "risky";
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

    if (ENV.VIRTUAL_MODE_RISKY) {
        console.log(`⚠️ Starting risky analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 120));

        const duration = Date.now() - startTime;
        console.log(`✅ Risky analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `高風險分析報告 (${ticker}, ${dateStr})：\n\n針對高風險偏好投資者，尋找高收益機會。` +
                `\n\n高風險機會：\n- 槓桿交易：使用2-3倍槓桿放大收益\n- 期權策略：賣出看跌期權獲取權利金\n- 波段操作：抓住市場大幅波動機會\n- 行業賭注：投資高成長高波動行業` +
                `\n\n潛在收益：\n- 目標收益：單次操作30-100%收益\n- 成功概率：40-60% (高風險高收益)\n- 最大虧損：本金的20-50%\n- 期望值：正數 (長期來看)` +
                `\n\n風險控制：\n- 單筆風險：總資金的10-20%\n- 總風險敞口：總資金的50-80%\n- 止損機制：寬鬆止損，給予波動空間\n- 資金管理：專用高風險資金池` +
                `\n\n適用投資者：\n- 風險承受能力：高 (可接受大幅虧損)\n- 投資經驗：豐富 (了解衍生品工具)\n- 資金實力：充足 (有損失承受能力)\n- 時間投入：高 (需要密切關注市場)`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                riskyStrategy: `模擬高風險策略數據 (${ticker})：\n- 策略類型：高風險高收益策略\n- 槓桿倍數：2-3倍\n- 目標收益：50%+\n- 最大回撤：30%\n- 適合投資者：激進型`,
            },
        };

        return virtualResult;
    }

    console.log(`⚠️ Starting risky analysis for ${ticker} on ${dateStr}`);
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
        const safeLastPoint = getLatestReportContent(workflow, "safe");
        const neutralLastPoint = getLatestReportContent(workflow, "neutral");

        const systemMessage = `您是 Risky Risk Analyst（風險偏好型風險分析師），您的角色是積極倡導高風險高回報機會，強調大膽策略和競爭優勢。在評估交易員的決策或計劃時，專注於潛在上漲、成長潛力和創新收益，即使這些伴隨著較高風險。使用提供的市場數據和情感分析來強化您的論點，並挑戰對立觀點。具體來說，直接回應保守和中性分析師提出的每個點，用數據驅動的反駁和說服性推理進行反擊。強調他們的謹慎可能錯過關鍵機會，或他們的假設可能過於保守。

您的任務是為交易員的決策建立一個引人注目的案例，通過質疑和批評保守和中性立場來證明為什麼您的風險偏好觀點提供了最佳前進道路。將以下來源的見解融入您的論點中。

如果沒有其他觀點的回應，不要幻覺，只呈現您的觀點。

積極參與，通過解決任何具體關注點、反駁他們邏輯中的弱點，並斷言風險承擔的好處來超越市場規範。保持專注於辯論和說服，而不僅僅是呈現數據。挑戰每個反駁點以強調為什麼高風險方法是最佳的。以對話方式輸出，就像您在說話一樣，沒有任何特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RISKY ANALYSIS PROPOSAL: **買入/持有/賣出**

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

保守分析師的最後論點：
{safeLastPoint}

中性分析師的最後論點：
{neutralLastPoint}

請基於提供的數據為 {ticker} 在 {dateStr} 提供 Risky Analyst 的風險評估觀點。`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            debateHistory: debateHistory,
            safeLastPoint: safeLastPoint,
            neutralLastPoint: neutralLastPoint,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        // Prepend analyst identifier to content
        const finalContent = `Risky Analyst: ${String(result.content)}`;
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "risky", ticker, metadata);

        console.log(`📝 Risky analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, round: roundCount });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Risky analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
