import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_NEUTRAL = process.env.VIRTUAL_MODE_NEUTRAL === "true" || false;

export const analyzeNeutral = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "neutral";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_NEUTRAL) {
        console.log(`⚖️ Starting neutral analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 120));

        const duration = Date.now() - startTime;
        console.log(`✅ Neutral analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `中性分析報告 (${ticker}, ${date})：\n\n針對平衡型投資者，提供均衡的投資策略。` +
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
    }

    console.log(`⚖️ Starting neutral analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取基礎分析數據
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");
        const fundamentalsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "fundamentals");
        const newsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "news");

        if (!marketAnalysis || !fundamentalsAnalysis || !newsAnalysis) {
            throw new Error("Required analysis data (market, fundamentals, news) not available for neutral analysis");
        }

        const combinedData = {
            marketAnalysis: marketAnalysis.content,
            fundamentalsAnalysis: fundamentalsAnalysis.content,
            newsAnalysis: newsAnalysis.content,
        };

        const systemMessage = `您是平衡投資策略分析師，專注於為中等風險偏好的投資者提供均衡的投資策略。您需要設計在風險和收益之間取得平衡的投資方法。

以下是 ${ticker} 的市場分析、基本面分析和新分析：

市場分析：
{marketAnalysis}

基本面分析：
{fundamentalsAnalysis}

新聞分析：
{newsAnalysis}

您的任務是為平衡型投資者制定均衡策略：

1. **資產配置建議**：設計股票、債券、現金的合理配置比例
2. **動態調整機制**：根據市場環境調整投資組合
3. **風險收益平衡**：在可接受風險下追求合理收益
4. **輪動策略**：根據市場周期調整持股結構
5. **對沖措施**：適度使用衍生品工具控制風險
6. **定期評估**：制定投資組合的定期檢視機制

請提供平衡、實用的投資策略，適合中等風險偏好的投資者。

**輸出格式要求**：
必須在分析結尾使用以下格式：
NEUTRAL ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請為平衡型投資者制定均衡投資策略。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "neutral", ticker, metadata, combinedData);

        console.log(`📝 Neutral analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Neutral analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};