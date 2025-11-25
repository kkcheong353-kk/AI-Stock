import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_RISK_JUDGE = process.env.VIRTUAL_MODE_RISK_JUDGE === "true" || false;

export const riskJudge = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "risk_judge";
    const modelType = step.params?.modelType || "deep";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_RISK_JUDGE) {
        console.log(`⚖️ Starting risk judge analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 200));

        const duration = Date.now() - startTime;
        console.log(`✅ Risk judge analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `風險評判報告 (${ticker}, ${date})：\n\n綜合評估投資風險，提供風險等級和控制建議。` +
                `\n\n風險評估總結：\n- 總體風險等級：中等風險 (5/10)\n- 市場風險：4/10 (市場波動適中)\n- 公司風險：3/10 (基本面穩健)\n- 流動性風險：2/10 (成交活躍)\n- 系統性風險：6/10 (宏觀環境影響較大)` +
                `\n\n風險控制建議：\n- 倉位控制：建議單票倉位不超過總資金的15%\n- 止損設置：跌破5%立即止損，跌破10%強制平倉\n- 分散投資：至少分散到5-8個相關標的\n- 定期檢視：每週檢視一次投資組合，每月調整一次` +
                `\n\n風險指標監控：\n- 技術指標：關注布林帶、RSI、MACD異常波動\n- 基本面指標：關注業績變臉、行業政策變化\n- 市場指標：關注大盤指數、行業指數波動\n- 資金指標：關注大資金流向和市場情緒變化` +
                `\n\n應急預案：\n- 輕度風險：調整倉位比例，適度減倉\n- 中度風險：執行止損計劃，控制損失\n- 重度風險：全面平倉，觀望市場恢復\n- 黑天鵝事件：立即執行風險隔離，保護本金`,
            metadata: {
                duration,
                tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                finishReason: "virtual",
                avgLogprobs: 0,
            },
            rawData: {
                riskAssessment: `模擬風險評估數據 (${ticker})：\n- 總體風險等級：中等 (5/10)\n- 最大承受損失：15%\n- 建議倉位：10-15%\n- 監控頻率：每週檢視\n- 應急預案：完善`,
            },
        };
    }

    console.log(`⚖️ Starting risk judge analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取所有分析結果進行風險評估
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");
        const fundamentalsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "fundamentals");
        const newsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "news");
        const bullAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "bull");
        const bearAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "bear");

        if (!marketAnalysis || !fundamentalsAnalysis || !newsAnalysis || !bullAnalysis || !bearAnalysis) {
            throw new Error("Required analysis data not available for risk judge");
        }

        const combinedData = {
            marketAnalysis: marketAnalysis.content,
            fundamentalsAnalysis: fundamentalsAnalysis.content,
            newsAnalysis: newsAnalysis.content,
            bullAnalysis: bullAnalysis.content,
            bearAnalysis: bearAnalysis.content,
        };

        const systemMessage = `您是風險評判專家，負責綜合所有分析結果評估投資風險並制定風險控制策略。您需要從多個維度評估風險，提供專業的風險管理建議。

以下是 ${ticker} 的各項分析結果：

市場分析：
{marketAnalysis}

基本面分析：
{fundamentalsAnalysis}

新聞分析：
{newsAnalysis}

看漲分析：
{bullAnalysis}

看跌分析：
{bearAnalysis}

您的任務是進行全面風險評估：

1. **風險等級評定**：從市場風險、公司風險、流動性風險、系統性風險等多個維度評估
2. **風險量化分析**：為各項風險賦予量化評分和概率估計
3. **風險控制策略**：制定倉位管理、止損設置、分散投資等具體措施
4. **風險指標監控**：確定需要重點監控的風險指標和預警機制
5. **應急預案制定**：為不同風險等級制定相應的應對措施
6. **投資者適配**：根據風險評估結果建議適合的投資者類型

請提供專業、全面的風險評估報告，幫助投資者做出明智的風險管理決策。

**輸出格式要求**：
必須在分析結尾使用以下格式：
RISK JUDGE ASSESSMENT: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請進行全面風險評估並制定風險控制策略。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "risk_judge", ticker, metadata, combinedData);

        console.log(`📝 Risk judge analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Risk judge analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};