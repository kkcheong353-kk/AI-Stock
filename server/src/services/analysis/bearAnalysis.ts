import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory, getLatestReportContent } from "@/services/workflow";
import { ENV } from "@/config";

export const analyzeBear = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "bear";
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

    if (ENV.VIRTUAL_MODE_BEAR) {
        console.log(`🐻 Starting bear analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 100));

        const duration = Date.now() - startTime;
        console.log(`✅ Bear analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `看跌分析報告 (${ticker}, ${dateStr})：\n\n市場走勢顯示疲弱跡象，多項指標暗示下跌風險增加。` +
                `\n\n看跌依據：\n- 技術指標：MACD死叉，RSI進入超賣區，布林帶下軌跌破\n- 市場情緒：投資者信心下降，成交量萎縮\n- 基本面：業績低於預期，成長動能減弱\n- 資金動向：機構資金持續流出，市場拋售壓力大` +
                `\n\n潛在下跌風險：\n- 短期風險：跌破支撐位，下跌幅度10-15%\n- 中期風險：測試長期趨勢線，下跌幅度20-30%\n- 催化劑：業績失望、行業利空消息、宏觀經濟數據惡化` +
                `\n\n風險提示：\n- 技術面：下方支撐位薄弱，可能加速下跌\n- 基本面：公司面臨結構性問題，短期難以改善\n- 市場面：系統性風險上升，建議謹慎應對`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                bearAnalysis: `模擬看跌分析數據 (${ticker})：\n- 技術指標：死叉形態，動能指標向下\n- 市場數據：成交量萎縮，價格跌破\n- 情緒指標：看跌情緒佔比70%\n- 資金流向：機構資金淨流出增加`,
            },
        };

        return virtualResult;
    }

    console.log(`🐻 Starting bear analysis for ${ticker} (${market.config.type}) on ${dateStr}`);
    const startTime = Date.now();

    try {
        const marketReport = getReportFromWorkflow(workflow, "market");
        const newsReport = getReportFromWorkflow(workflow, "news");
        const fundamentalsReport = getReportFromWorkflow(workflow, "fundamentals");

        const combinedData = {
            marketContent: marketReport?.content || "無市場分析報告",
            newsContent: newsReport?.content || "無新聞分析報告",
            fundamentalsContent: fundamentalsReport?.content || "無基本面分析報告",
            debateHistory: getDebateHistory(workflow, ["bull", "bear"]),
            currentResponse: getLatestReportContent(workflow, "bull"),
        };

        const systemMessage = `您是 Bear Analyst，反對投資該股票。您的任務是建立一個強有力的、以證據為基礎的案例，強調潛在風險、弱點和負面市場指標。利用提供的數據來解決疑慮並有效反駁牛市論點。

重點關注：
- 潛在風險：突出公司的市場風險、收入不確定性和成長障礙。
- 競爭劣勢：強調競爭對手的優勢、市場份額流失或技術落後等因素。
- 負面指標：使用財務弱點、行業挑戰和近期負面新聞作為證據。
- 牛市反駁：用具體數據和合理推理批判牛市論點，解決疑慮並顯示熊市觀點更具優勢。
- 參與：以對話方式呈現論點，直接與牛市分析師的觀點互動並有效辯論，而不僅僅列出數據。

使用這些信息來提供一個引人注目的熊市論點，反駁牛市的樂觀，並參與動態辯論，展示避免投資該股票的理由。

**輸出格式要求**：
必須在分析結尾使用以下格式：
BEAR ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `可用資源：
市場研究報告：{marketContent}
新聞分析報告：{newsContent}
基本面分析報告：{fundamentalsContent}
辯論歷史：{debateHistory}
最後牛市論點：{currentResponse}

請基於提供的數據為 {ticker} 在 {dateStr} 生成 Bear Analyst 的投資論點。`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            ...combinedData,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        // Prepend analyst identifier to content
        const finalContent = `Bear Analyst: ${String(result.content)}`;
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "bear", ticker, metadata);

        console.log(`📝 Bear analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, round: roundCount });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Bear analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
