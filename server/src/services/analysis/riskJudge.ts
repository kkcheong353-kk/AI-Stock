import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory } from "@/services/workflow";
import { ENV } from "@/config";

export const riskJudge = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "risk_judge";
    const llmModel = step.params?.llmModel || "deep";
    const selectedLlm = llm[llmModel];

    const dateStr = market.marketDateStr;

    const traderDecision = getReportFromWorkflow(workflow, "trader");
    const marketReport = getReportFromWorkflow(workflow, "market");
    const newsReport = getReportFromWorkflow(workflow, "news");
    const fundamentalsReport = getReportFromWorkflow(workflow, "fundamentals");

    // 檢查快取
    const cachedResult = await getAnalysisCache(market, ticker, analysisType);
    const { isComplete } = validateCachedResult(cachedResult);

    if (isComplete) {
        console.log(`📂 Returning cached ${analysisType} for ${ticker} on ${dateStr}`);
        return cachedResult!;
    }

    if (ENV.VIRTUAL_MODE_RISK_JUDGE) {
        console.log(`⚖️ Starting risk judge for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Risk judge completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content: `Risk Judge: 綜合風險分析後，建議買入。風險等級：MEDIUM。`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
        };
    }

    console.log(`⚖️ Starting risk judge for ${ticker} on ${dateStr}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在
        const traderDecisionContent = traderDecision?.content || "無交易員決策";
        const marketContent = marketReport?.content || "無市場分析報告";
        const newsContent = newsReport?.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport?.content || "無基本面分析報告";
        const riskDebateHistory = getDebateHistory(workflow, ["risky", "safe", "neutral"]);

        const systemMessage = `您是 Risk Management Judge and Debate Facilitator（風險管理法官和辯論主持人），您的目標是評估 Risky、Safe 和 Neutral 三個風險分析師之間的辯論，並決定交易員的最佳行動方案。

您的決策必須導致明確的建議：買入、賣出或持有。僅在有強烈理由支持時才選擇持有，不要因為各方觀點看似合理就作為後備選擇。力求清晰和果斷。

決策指南：
1. **總結關鍵論點**：從每位分析師中提取最有力的觀點，重點關注與當前情境的相關性。
2. **提供理據**：用辯論中的直接引用和反駁論點支持您的建議。
3. **調整交易員計劃**：從交易員的原始計劃開始，並根據分析師的見解進行調整。
4. **風險等級評估**：提供 0-100 的數值風險等級和具體建議。

**風險等級數值化評估（0-100）**：
請根據以下標準評估風險等級，並以 0-100 的數值表示（數字越大風險越高）：

風險等級量表：
- 0-20：極低風險 - 穩定的藍籌股，財務健康，市場地位穩固
- 21-40：低風險 - 成熟企業，穩定現金流，輕微波動
- 41-60：中等風險 - 成長型企業，有一定不確定性但基本面尚可
- 61-80：高風險 - 波動性大，財務壓力，市場競爭激烈
- 81-100：極高風險 - 嚴重財務問題，重大不確定性，投機性質

評估維度（綜合考慮）：
1. **財務健康度（30%）**：負債率、現金流、盈利能力
2. **市場波動性（25%）**：股價波動、Beta值、技術指標
3. **行業風險（20%）**：行業競爭、監管風險、市場飽和度
4. **基本面風險（25%）**：營收成長、市場地位、管理品質

交付物：
- 明確且可操作的建議：買入、賣出或持有。
- 錨定於辯論中的詳細推理。
- 精確的 0-100 風險分數。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RISK JUDGE ANALYSIS PROPOSAL: **買入/持有/賣出**
RISK LEVEL: **[0-100的整數]**

範例：
RISK LEVEL: **45**
RISK LEVEL: **78**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。

專注於可操作的見解，批判性評估所有觀點，確保每個決策都能帶來更好的結果。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `以下是相關的分析報告和決策：

投資計劃：
{traderDecisionContent}

市場分析報告：
{marketContent}

新聞分析報告：
{newsContent}

基本面分析報告：
{fundamentalsContent}

風險辯論歷史：
{riskDebateHistory}

請基於提供的數據為 {ticker} 在 {dateStr} 提供最終風險評估和投資建議。`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            traderDecisionContent: traderDecisionContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            riskDebateHistory: riskDebateHistory,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "risk_judge", ticker, metadata);

        console.log(`📝 Risk judge analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Risk judge failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
