import { ChatPromptTemplate } from "@langchain/core/prompts";
import { AnalysisContext, WorkflowStep, AnalysisResult, LangChainResponse } from "@/types";
import { getAnalysisCache, saveAnalysisCache, validateCachedResult, createAnalysisMetadata, enrichAnalysisResult } from "@/utils";
import { getReportFromWorkflow } from "@/services/workflow";
import { ENV } from "@/config";

export const trader = async (ctx: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> => {
    const { llm, ticker, analysisTime, market, requestId, tokenTracker, workflow } = ctx;
    const analysisType = step.analysisType || "trader";
    const llmModel = step.params?.llmModel || "deep";
    const selectedLlm = llm[llmModel];

    const dateStr = market.marketDateStr;

    // 檢查快取
    const cachedResult = await getAnalysisCache(market, ticker, analysisType);
    const { isComplete } = validateCachedResult(cachedResult);

    if (isComplete) {
        console.log(`📂 Returning cached ${analysisType} decision for ${ticker} on ${dateStr}`);
        return cachedResult!;
    }

    if (ENV.VIRTUAL_MODE_TRADER) {
        console.log(`📈 Starting trader analysis for ${ticker} on ${dateStr} (VIRTUAL MODE)`);
        const startTime = Date.now();

        // 模擬處理時間
        await new Promise((resolve) => setTimeout(resolve, 150));

        const duration = Date.now() - startTime;
        console.log(`✅ Trader analysis completed for ${ticker} in ${duration}ms (VIRTUAL)`);

        const virtualResult = {
            content:
                `交易員分析報告 (${ticker}, ${dateStr})：\n\n基於技術分析和市場動態，制定具體交易策略。` +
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

        return virtualResult;
    }

    console.log(`📈 Starting trader analysis for ${ticker} (${market.config.type}) on ${dateStr}`);
    const startTime = Date.now();

    try {
        const investmentPlan = getReportFromWorkflow(workflow, "research_manager");
        const marketReport = getReportFromWorkflow(workflow, "market");
        const newsReport = getReportFromWorkflow(workflow, "news");
        const fundamentalsReport = getReportFromWorkflow(workflow, "fundamentals");

        // 檢查必要數據是否存在
        const investmentPlanContent = investmentPlan?.content || "無投資計劃";
        const marketContent = marketReport?.content || "無市場分析報告";
        const newsContent = newsReport?.content || "無新聞分析報告";
        const fundamentalsContent = fundamentalsReport?.content || "無基本面分析報告";

        // 添加數據完整性檢查
        console.log(`📊 Trader input data validation:`);
        console.log(`   Investment plan length: ${investmentPlanContent.length} chars`);
        console.log(`   Market content length: ${marketContent.length} chars`);
        console.log(`   News content length: ${newsContent.length} chars`);
        console.log(`   Fundamentals content length: ${fundamentalsContent.length} chars`);

        // 檢查是否有足夠的數據進行分析
        const totalContentLength = investmentPlanContent.length + marketContent.length + newsContent.length + fundamentalsContent.length;
        if (totalContentLength < 200) {
            console.warn(`⚠️ Warning: Total input content is very short (${totalContentLength} chars). Analysis may be limited.`);
        }

        const systemMessage = `您是專業交易員，負責將投資計劃轉化為具體、可執行的交易決策。

**核心分析要求**：
1. **投資計劃評估**：總結研究經理的建議，解釋關鍵投資理由和核心觀點
2. **市場與基本面分析**：評估技術指標、財務健康狀況和成長前景，提供具體數據支持
3. **風險與機會評估**：識別主要風險因素和潛在機會，量化風險等級和影響程度
4. **交易策略制定**：
   - **建議行動**：明確說明買入/賣出/持有的理由
   - **倉位規模**：建議具體的倉位百分比 (例如：20-30% 倉位)
   - **止損設置**：具體的止損價格或百分比 (例如：5-10% 止損)
   - **止盈設置**：具體的止盈目標
   - **時間框架**：短期/中期/長期投資建議
5. **最終建議**：基於以上分析的明確結論

**重要**：必須提供至少 800 字的詳細分析。不要只輸出結尾格式，分析內容必須豐富且具體，包含數據驅動的推理和具體數字。

使用數據驅動的推理，包含具體數字和邏輯鏈。確保建議基於數據驅動的分析。

**輸出格式要求**：
必須在分析結尾使用以下格式：
TRADER ANALYSIS PROPOSAL: **買入/持有/賣出**

**重要指示**：請專注於分析內容，絕對不要添加任何免責聲明、法律聲明、投資建議免責聲明或其他不相關的內容。僅提供分析和建議。`;

        const prompt = ChatPromptTemplate.fromMessages([
            ["system", systemMessage],
            [
                "human",
                `投資計劃：
{investmentPlanContent}

市場分析報告：
{marketContent}

新聞分析報告：
{newsContent}

基本面分析報告：
{fundamentalsContent}

對於 {ticker} 在 {dateStr} 的具體交易決策是什麼？`,
            ],
        ]);

        const chain = prompt.pipe(selectedLlm);
        const result = (await chain.invoke({
            investmentPlanContent: investmentPlanContent,
            marketContent: marketContent,
            newsContent: newsContent,
            fundamentalsContent: fundamentalsContent,
            ticker: ticker,
            dateStr: dateStr,
        })) as LangChainResponse;

        const finalContent = String(result.content);
        const metadata = createAnalysisMetadata(startTime, result);
        tokenTracker.add(metadata.tokenUsage);

        const analysisResult = enrichAnalysisResult(finalContent, "trader", ticker, metadata);

        console.log(`📝 Trader analysis generated`);
        console.log(`🏁 Finish reason (additional): ${result.additional_kwargs?.finishReason || "unknown"}`);

        // 保存快取
        const reportId = await saveAnalysisCache(market, ticker, analysisType, analysisResult, { requestId });
        if (reportId) {
            analysisResult.reportId = reportId;
        }

        return analysisResult;
    } catch (error) {
        console.error(`❌ Trader failed for ${ticker}:`, (error as Error).message);
        throw error;
    }
};
