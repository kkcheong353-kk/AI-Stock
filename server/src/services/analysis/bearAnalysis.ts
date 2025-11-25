import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext } from "../../types/analysis";
import { WorkflowStep } from "../../types/workflow";
import { AnalysisResult } from "../../types/analysis";
import { getCachedAnalysis } from "../../utils/fileUtils";
import { createAnalysisMetadata, enrichAnalysisResult } from "../../utils/helpers";
import { saveReportDual } from "../workflow";
import { LangChainResponse } from "../../types/common";

// Import virtual mode flags from server config
const VIRTUAL_MODE_BEAR = process.env.VIRTUAL_MODE_BEAR === "true" || false;

export const analyzeBear = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, date, marketConfig, requestId, tokenTracker } = ctx;
    const analysisType = step.analysisType || "bear";
    const modelType = step.params?.modelType || "quick";
    const selectedLlm = llm[modelType];

    // 檢查快取
    const cachedResult = await getCachedAnalysis(marketConfig.type, ticker, date, analysisType);
    if (cachedResult) {
        console.log(`📂 Returning cached ${analysisType} analysis for ${ticker} on ${date}`);
        return cachedResult;
    }

    if (VIRTUAL_MODE_BEAR) {
        console.log(`🐻 Starting bear analysis for ${ticker} on ${date} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 100));

        const duration = Date.now() - startTime;
        console.log(`✅ Bear analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        return {
            content:
                `看跌分析報告 (${ticker}, ${date})：\n\n市場走勢顯示疲弱跡象，多項指標暗示下跌風險增加。` +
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
    }

    console.log(`🐻 Starting bear analysis for ${ticker} (${marketConfig.type}) on ${date}`);
    const startTime = Date.now();

    try {
        // 獲取市場分析結果作為基礎
        const marketAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "market");
        const newsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "news");
        const fundamentalsAnalysis = await getCachedAnalysis(marketConfig.type, ticker, date, "fundamentals");

        if (!marketAnalysis || !newsAnalysis || !fundamentalsAnalysis) {
            throw new Error("Required analysis data (market, news, fundamentals) not available for bear analysis");
        }

        const combinedData = {
            marketAnalysis: marketAnalysis.content,
            newsAnalysis: newsAnalysis.content,
            fundamentalsAnalysis: fundamentalsAnalysis.content,
        };

        const systemMessage = `您是一位看跌分析助理，專注於識別市場的下跌風險和看跌信號。您是交易決策團隊的一員，您的分析將幫助團隊避免潛在的下跌風險。

以下是 ${ticker} 的綜合分析數據：

市場分析：
{marketAnalysis}

新聞分析：
{newsAnalysis}

基本面分析：
{fundamentalsAnalysis}

您的任務是從看跌的角度分析這些數據，識別下跌風險和消極信號：

1. **技術面看跌信號**：識別價格走勢、技術指標、圖表形態等方面的看跌訊號
2. **基本面消極因素**：分析財務數據、新聞事件等方面的負面因素
3. **市場情緒和資金動向**：評估投資者情緒、資金流出情況
4. **潛在催化劑**：識別可能觸發下跌的事件或消息
5. **目標價位和時間框架**：設定合理的下跌目標和時間預期
6. **風險評估**：評估下跌的可能性和嚴重程度

請提供謹慎的看跌分析，幫助交易團隊避免重大損失。

**輸出格式要求**：
必須在分析結尾使用以下格式：
BEAR ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            ["human", "請從看跌角度分析這些數據並提供投資建議。"],
        ]);

        // 生成報告
        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke(combinedData)) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "bear", ticker, metadata, combinedData);

        console.log(`📝 Bear analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        await saveReportDual(requestId, marketConfig.type, ticker, date, analysisType, analysisResult);

        return analysisResult;
    } catch (error) {
        console.error(`❌ Bear analysis failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};