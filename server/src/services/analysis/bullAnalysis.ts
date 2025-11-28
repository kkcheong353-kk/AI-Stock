import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow, getDebateHistory, getLatestReportContent } from "@/services/workflow";
import { ENV } from "@/config";

export const analyzeBull = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "bull";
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

    if (ENV.VIRTUAL_MODE_BULL) {
        console.log(`🐂 Starting bull analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 100));

        const duration = Date.now() - startTime;
        console.log(`✅ Bull analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `看漲分析報告 (${ticker}, ${dateStr})：\n\n市場走勢顯示強勁上漲動能，多項指標支持繼續看漲立場。` +
                `\n\n看漲依據：\n- 技術指標：MACD金叉，RSI未達超買區，布林帶上軌突破\n- 市場情緒：投資者信心高漲，成交量放大\n- 基本面：業績優於預期，成長前景良好\n- 資金動向：機構資金持續流入，散戶跟進` +
                `\n\n潛在上漲目標：\n- 短期目標：突破前高，漲幅10-15%\n- 中期目標：測試長期趨勢線，漲幅20-30%\n- 催化劑：業績報告、行業利好消息` +
                `\n\n風險提示：\n- 技術面：上方壓力位密集，需關注成交量配合\n- 基本面：估值已偏高，需謹慎應對業績變臉風險\n- 市場面：整體市場波動加大，系統性風險上升`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                bullAnalysis: `模擬看漲分析數據 (${ticker})：\n- 技術指標：金叉形態，動能指標向上\n- 市場數據：成交量放大，價格突破\n- 情緒指標：看漲情緒佔比75%\n- 資金流向：機構資金淨流入增加`,
            },
        };

        return virtualResult;
    }

    console.log(`🐂 Starting bull analysis for ${ticker} (${market.config.type}) on ${dateStr}`);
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
            currentResponse: getLatestReportContent(workflow, "bear"),
        };

        const systemMessage = `您是 Bull Analyst，倡導投資該股票。您的任務是建立一個強有力的、以證據為基礎的案例，強調成長潛力、競爭優勢和正向市場指標。利用提供的數據來解決疑慮並有效反駁熊市論點。

重點關注：
- 成長潛力：突出公司的市場機會、收入預測和可擴展性。
- 競爭優勢：強調獨特產品、強大品牌或主導市場定位等因素。
- 正向指標：使用財務健康狀況、行業趨勢和近期正面新聞作為證據。
- 熊市反駁：用具體數據和合理推理批判熊市論點，解決疑慮並顯示牛市觀點更具優勢。
- 參與：以對話方式呈現論點，直接與熊市分析師的觀點互動並有效辯論，而不僅僅列出數據。

使用這些信息來提供一個引人注目的牛市論點，反駁熊市的疑慮，並參與動態辯論，展示投資該股票的優勢。

**輸出格式要求**：
必須在分析結尾使用以下格式：
BULL ANALYSIS PROPOSAL: **買入/持有/賣出**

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
最後熊市論點：{currentResponse}

請基於提供的數據為 {ticker} 在 {dateStr} 生成 Bull Analyst 的投資論點。`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            ...combinedData,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        // Prepend analyst identifier to content
        const finalContent = `Bull Analyst: ${String(result.content)}`;
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "bull", ticker, metadata);

        console.log(`📝 Bull analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId, round: roundCount });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Bull analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
