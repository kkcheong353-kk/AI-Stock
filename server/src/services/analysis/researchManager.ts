import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_RESEARCH = process.env.VIRTUAL_MODE_RESEARCH === "true" || false;

export const researchManager = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "research";
    const modelType = step.params?.modelType || "deep";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_RESEARCH) {
        console.log(`🔬 Starting research manager analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 300));

        const duration = Date.now() - startTime;
        console.log(`✅ Research manager analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `研究經理分析報告 (${ticker}, ${date})：\n\n綜合各項分析結果，制定最終投資決策建議。` +
                `\n\n分析總結：\n- 市場分析：技術指標顯示中性偏多趨勢\n- 新聞分析：整體情緒正面，利好消息佔優\n- 基本面分析：財務狀況健康，估值合理\n- 看漲分析：上漲機會存在但需謹慎\n- 看跌分析：下跌風險可控，支撐位堅實` +
                `\n\n決策依據：\n- 多空平衡：看漲因素55%，看跌因素45%\n- 信心指數：7.2/10 (中等偏高信心)\n- 風險評估：中等風險，適合積極型投資者\n- 時間框架：建議持有3-6個月觀察` +
                `\n\n投資建議：\n- 主要建議：持有現有倉位，適度關注上漲機會\n- 替代方案：如市場環境惡化，可考慮減倉\n- 止損點位：跌破關鍵支撐位時止損\n- 目標價位：基於合理估值計算的目標價` +
                `\n\n後續跟蹤：\n- 關鍵指標：關注業績報告和行業動態\n- 風險監控：定期評估系統性風險變化\n- 調整時機：重大事件發生時重新評估`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                researchSummary: `模擬研究總結數據 (${ticker})：\n- 各分析權重：市場40%、新聞20%、基本面30%、情緒10%\n- 綜合評分：7.2分 (滿分10分)\n- 決策信心：中等偏高\n- 建議類型：持有觀望`,
            },
        };
    }

    console.log(`🔬 Starting research manager analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取所有分析結果
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");
        const newsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "news");
        const fundamentalsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "fundamentals");
        const bullAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "bull");
        const bearAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "bear");

        if (!marketAnalysis || !newsAnalysis || !fundamentalsAnalysis || !bullAnalysis || !bearAnalysis) {
            throw new Error("Required analysis data not available for research manager");
        }

        const combinedData = {
            marketAnalysis: marketAnalysis.content,
            newsAnalysis: newsAnalysis.content,
            fundamentalsAnalysis: fundamentalsAnalysis.content,
            bullAnalysis: bullAnalysis.content,
            bearAnalysis: bearAnalysis.content,
        };

        const systemMessage = `您是研究經理，負責整合所有分析結果並制定最終投資決策。您是交易決策團隊的核心決策者，需要基於團隊成員的分析結果做出綜合判斷。

以下是 ${ticker} 的各項分析結果：

市場分析：
{marketAnalysis}

新聞分析：
{newsAnalysis}

基本面分析：
{fundamentalsAnalysis}

看漲分析：
{bullAnalysis}

看跌分析：
{bearAnalysis}

您的任務是整合所有分析結果，制定最終投資決策：

1. **分析總結**：總結各項分析的核心發現和結論
2. **多空平衡評估**：權衡看漲和看跌因素，給出綜合評分
3. **風險評估**：評估整體投資風險和不確定性
4. **投資建議**：基於綜合分析給出明確的投資建議
5. **執行策略**：提供具體的買賣時機和倉位管理建議
6. **後續跟蹤**：制定後續監控和調整計劃

請提供專業、平衡的投資決策建議，充分考慮風險管理原則。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RESEARCH MANAGER PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請整合所有分析結果並制定最終投資決策。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "research", ticker, metadata, combinedData);

        console.log(`📝 Research manager analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Research manager analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};