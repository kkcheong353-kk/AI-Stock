import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_TRADER = process.env.VIRTUAL_MODE_TRADER === "true" || false;

export const trader = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "trader";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_TRADER) {
        console.log(`📈 Starting trader analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 150));

        const duration = Date.now() - startTime;
        console.log(`✅ Trader analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `交易員分析報告 (${ticker}, ${date})：\n\n基於技術分析和市場動態，制定具體交易策略。` +
                `\n\n交易策略：\n- 主要策略：突破策略，等待價格突破關鍵阻力位\n- 入場時機：價格站上20日均線且成交量放大時\n- 止損位置：跌破10日均線下方2%\n- 目標價位：阻力位1 (漲幅8%)，阻力位2 (漲幅15%)` +
                `\n\n風險管理：\n- 單筆倉位：總資金的5-10%\n- 總風險敞口：不超過總資金的20%\n- 止損規則：技術止損+時間止損\n- 資金管理：金字塔式加倉，階梯式減倉` +
                `\n\n執行計劃：\n- 第一階段：建立基礎倉位 (30%)\n- 第二階段：突破確認後加倉 (50%)\n- 第三階段：目標價位1處減倉 (20%)\n- 第四階段：目標價位2處清倉` +
                `\n\n市場監控：\n- 關鍵指標：價格、成交量、技術指標\n- 觸發條件：突破信號+成交量確認\n- 退出條件：止損觸發或目標達成\n- 調整機制：市場環境變化時調整策略`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                tradingStrategy: `模擬交易策略數據 (${ticker})：\n- 策略類型：趨勢跟隨策略\n- 入場條件：技術指標金叉+成交量放大\n- 風險控制：止損5%，目標收益15%\n- 勝率估計：60%\n- 盈虧比：1:2.5`,
            },
        };
    }

    console.log(`📈 Starting trader analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取研究經理的決策作為基礎
        const researchResult = await getCachedAnalysis(marketConfig.type, ticker, date, "research");
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");

        if (!researchResult || !marketAnalysis) {
            throw new Error("Required analysis data (research, market) not available for trader");
        }

        const combinedData = {
            researchDecision: researchResult.content,
            marketAnalysis: marketAnalysis.content,
        };

        const systemMessage = `您是專業交易員，負責將研究決策轉化為具體可執行的交易策略。您需要制定詳細的交易計劃，包括入場時機、止損位置、目標價位和風險管理。

以下是 ${ticker} 的研究決策和市場分析：

研究決策：
{researchDecision}

市場分析：
{marketAnalysis}

您的任務是制定具體的交易策略：

1. **策略制定**：基於研究決策確定交易方向和策略類型
2. **入場條件**：設定具體的入場時機和確認條件
3. **止損設置**：確定止損位置和止損規則
4. **目標管理**：設定盈利目標和分批出場計劃
5. **風險控制**：制定資金管理和風險控制措施
6. **執行計劃**：提供階段性執行建議和調整機制

請提供專業、實用的交易策略，確保策略的可操作性和風險可控性。

**輸出格式要求**：
必須在分析結尾使用以下格式：
TRADER EXECUTION PLAN: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請制定具體的交易策略和執行計劃。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "trader", ticker, metadata, combinedData);

        console.log(`📝 Trader analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Trader analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};