import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory } from "@/services/workflow";
import { getConfigValue } from "@/config";

export const researchManager = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "research_manager";
    const llmModel = step.params?.llmModel || "deep";
    const selectedLlm = llm[llmModel];

    const dateStr = market.marketDateStr;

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

    const virtualModeResearchManager = await getConfigValue<boolean>("VIRTUAL_MODE_RESEARCH_MANAGER");
    if (virtualModeResearchManager) {
        console.log(`🤖 Starting research manager for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Research manager completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `研究經理評估 (${ticker}, ${dateStr})：\n\n基於 Bull/Bear 辯論的綜合分析，建議 **買入** 該股票。\n\n辯論總結：\n- Bull 觀點：市場趨勢向上，基本面強勁\n- Bear 觀點：存在風險但論點較弱\n\n投資計劃：\n- 推薦：買入\n- 理由：Bull 論點更具說服力\n- 行動：立即執行買入策略` +
                `\n\n| 辯論階段 | 評估 | 結論 |\n|----------|------|------|\n| Bull 分析 | 強勁 | 支持買入 |\n| Bear 分析 | 謹慎 | 風險可控 |\n| **最終建議** | **買入** | **積極** |`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {},
        };

        return virtualResult;
    }

    console.log(`🤖 Starting research manager for ${ticker} on ${dateStr}`);
    const startTime = Date.now();

    try {
        // 檢查必要數據是否存在並且不為空
        const debateHistory = getDebateHistory(workflow, ["bull", "bear"]);
        const marketContent = marketReport?.content || "無市場分析報告";
        const newsContent = newsReport?.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport?.content || "無基本面分析報告";

        // 強制檢查：確保所有內容都不為空
        if (!debateHistory.trim() || !marketContent.trim() || !newsContent.trim() || !fundamentalsContent.trim()) {
            throw new Error(
                `Research manager data is empty: debateHistory=${!!debateHistory.trim()}, market=${!!marketContent.trim()}, news=${!!newsContent.trim()}, fundamentals=${!!fundamentalsContent.trim()}`
            );
        }

        const systemMessage = `作為投資組合經理和辯論主持人，您的角色是批判性地評估這輪辯論並做出明確決定：與空頭分析師一致、與多頭分析師一致，或僅在強烈理由的情況下選擇持有。

簡潔總結雙方的關鍵點，重點關注最有說服力的證據或推理。您的推薦——買入、賣出或持有——必須清晰且可操作。避免僅僅因為雙方都有有效觀點就默認選擇持有；基於辯論的最強論點做出立場。

此外，為交易者制定詳細的投資計劃。這應該包括：

您的推薦：一個由最有說服力的論點支持的明確立場。
理由：解釋這些論點如何導致您的結論。
戰略行動：實施推薦的具體步驟。
考慮您在類似情況下的過去錯誤。使用這些見解來完善您的決策制定，確保您正在學習和改進。以對話方式呈現您的分析，就像自然說話一樣，沒有特殊格式。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RESEARCH MANAGER ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `這是辯論歷史：
{debateHistory}

市場分析報告：
{marketContent}

新聞分析報告：
{newsContent}

基本面分析報告：
{fundamentalsContent}

對於公司 {ticker} 在 {dateStr} 的投資決策和計劃是什麼？`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            debateHistory: debateHistory,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "research_manager", ticker, metadata);

        console.log(`📝 Research manager analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId });

        return analysisResult;
    } catch (error) {
        console.error(`❌ Research manager failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
