import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_SAFE = process.env.VIRTUAL_MODE_SAFE === "true" || false;

export const analyzeSafe = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "safe";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_SAFE) {
        console.log(`🛡️ Starting safe analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 120));

        const duration = Date.now() - startTime;
        console.log(`✅ Safe analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `保守分析報告 (${ticker}, ${date})：\n\n針對風險偏好低的投資者，提供穩健投資策略。` +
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
    }

    console.log(`🛡️ Starting safe analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取基礎分析數據
        const fundamentalsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "fundamentals");
        const bearAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "bear");

        if (!fundamentalsAnalysis || !bearAnalysis) {
            throw new Error("Required analysis data (fundamentals, bear) not available for safe analysis");
        }

        const combinedData = {
            fundamentalsAnalysis: fundamentalsAnalysis.content,
            bearAnalysis: bearAnalysis.content,
        };

        const systemMessage = `您是保守投資策略分析師，專注於為風險偏好低的投資者提供穩健的投資策略。您需要設計注重資本保全和穩定收益的投資方法，避免高風險操作。

以下是 ${ticker} 的基本面分析和看跌分析：

基本面分析：
{fundamentalsAnalysis}

看跌分析：
{bearAnalysis}

您的任務是為保守投資者制定穩健策略：

1. **價值投資機會**：識別低估值、高品質的投資標的
2. **防守型策略**：設計注重資本保全的投資方法
3. **分散投資計劃**：制定降低風險的資產配置策略
4. **股息收益策略**：尋找穩定股息收益的投資機會
5. **風險控制措施**：建立嚴格的風險管理機制
6. **長期投資建議**：提供適合長期持有的投資建議

請提供保守、穩健的投資策略，強調風險控制和資本保全。

**輸出格式要求**：
必須在分析結尾使用以下格式：
SAFE ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請為保守投資者制定穩健投資策略。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "safe", ticker, metadata, combinedData);

        console.log(`📝 Safe analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Safe analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};