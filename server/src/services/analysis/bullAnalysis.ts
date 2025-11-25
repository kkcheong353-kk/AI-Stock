import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_BULL = process.env.VIRTUAL_MODE_BULL === "true" || false;

export const analyzeBull = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "bull";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_BULL) {
        console.log(`🐂 Starting bull analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 100));

        const duration = Date.now() - startTime;
        console.log(`✅ Bull analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `看漲分析報告 (${ticker}, ${date})：\n\n市場走勢顯示強勁上漲動能，多項指標支持繼續看漲立場。` +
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
    }

    console.log(`🐂 Starting bull analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取市場分析結果作為基礎
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");
        const newsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "news");
        const fundamentalsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "fundamentals");

        if (!marketAnalysis || !newsAnalysis || !fundamentalsAnalysis) {
            throw new Error("Required analysis data (market, news, fundamentals) not available for bull analysis");
        }

        const combinedData = {
            marketAnalysis: marketAnalysis.content,
            newsAnalysis: newsAnalysis.content,
            fundamentalsAnalysis: fundamentalsAnalysis.content,
        };

        const systemMessage = `您是一位看漲分析助理，專注於識別市場的上漲機會和看漲信號。您是交易決策團隊的一員，您的分析將幫助團隊把握市場的上漲機會。

以下是 ${ticker} 的綜合分析數據：

市場分析：
{marketAnalysis}

新聞分析：
{newsAnalysis}

基本面分析：
{fundamentalsAnalysis}

您的任務是從看漲的角度分析這些數據，識別上漲機會和積極信號：

1. **技術面看漲信號**：識別價格走勢、技術指標、圖表形態等方面的看漲訊號
2. **基本面積極因素**：分析財務數據、新聞事件等方面的正面因素
3. **市場情緒和資金動向**：評估投資者情緒、資金流入情況
4. **潛在催化劑**：識別可能觸發上漲的事件或消息
5. **目標價位和時間框架**：設定合理的上漲目標和時間預期
6. **風險評估**：即使在看漲立場下也要提及潛在風險

請提供建設性的看漲分析，幫助交易團隊把握上漲機會。

**輸出格式要求**：
必須在分析結尾使用以下格式：
BULL ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請從看漲角度分析這些數據並提供投資建議。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "bull", ticker, metadata, combinedData);

        console.log(`📝 Bull analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Bull analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};