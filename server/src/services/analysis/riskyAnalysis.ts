import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_RISKY = process.env.VIRTUAL_MODE_RISKY === "true" || false;

export const analyzeRisky = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "risky";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_RISKY) {
        console.log(`⚠️ Starting risky analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 120));

        const duration = Date.now() - startTime;
        console.log(`✅ Risky analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `高風險分析報告 (${ticker}, ${date})：\n\n針對高風險偏好投資者，尋找高收益機會。` +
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
    }

    console.log(`⚠️ Starting risky analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取基礎分析數據
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");
        const bullAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "bull");

        if (!marketAnalysis || !bullAnalysis) {
            throw new Error("Required analysis data (market, bull) not available for risky analysis");
        }

        const combinedData = {
            marketAnalysis: marketAnalysis.content,
            bullAnalysis: bullAnalysis.content,
        };

        const systemMessage = `您是高風險投資策略分析師，專注於為高風險偏好投資者尋找高收益機會。您需要設計適合激進投資者的投資策略，包括槓桿使用、衍生品工具和波段操作。

以下是 ${ticker} 的市場分析和看漲分析：

市場分析：
{marketAnalysis}

看漲分析：
{bullAnalysis}

您的任務是為高風險投資者制定激進策略：

1. **高風險機會識別**：尋找市場中的高收益機會點
2. **槓桿和衍生品策略**：設計使用槓桿和期權的投資策略
3. **波段操作計劃**：制定抓住市場波動的交易計劃
4. **收益和風險評估**：評估潛在收益和巨大風險
5. **資金管理建議**：為高風險投資提供資金管理建議
6. **適用性評估**：確定適合的投資者類型

請提供專業的高風險投資策略，但必須強調風險的重要性。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RISKY ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請為高風險投資者制定激進投資策略。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "risky", ticker, metadata, combinedData);

        console.log(`📝 Risky analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Risky analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};