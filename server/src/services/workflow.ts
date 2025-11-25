import { EventEmitter } from "events";
import { AnalysisContext } from "@/types/analysis";
import { WorkflowStep } from "@/types/workflow";
import { TokenUsage } from "@/types/common";
import { AnalysisResult } from "@/types/analysis";
import { Request } from "@/models/Request";
import { Report } from "@/models/Report";
import { saveCachedAnalysis } from "@/utils/fileUtils";
import { MARKET_CONFIGS } from "@/config/marketConfigs";
import { createQuickThinkingLLM, createDeepThinkingLLM } from "@/config/llmConfigs";
import { MarketType } from "@/types/market";
import { TokenTracker } from "@/utils/tokenTracker";

// Debate configuration
const MAX_DEBATE_ROUNDS = parseInt(process.env.MAX_DEBATE_ROUNDS || "1", 10);
const MAX_RISK_DEBATE_ROUNDS = parseInt(process.env.MAX_RISK_DEBATE_ROUNDS || "1", 10);
import { analyzeMarket } from "@/services/analysis/marketAnalysis";
import { analyzeNews } from "@/services/analysis/newsAnalysis";
import { analyzeFundamentals } from "@/services/analysis/fundamentalsAnalysis";
import { analyzeBull } from "@/services/analysis/bullAnalysis";
import { analyzeBear } from "@/services/analysis/bearAnalysis";
import { researchManager } from "@/services/analysis/researchManager";
import { trader } from "@/services/analysis/trader";
import { analyzeRisky } from "@/services/analysis/riskyAnalysis";
import { analyzeSafe } from "@/services/analysis/safeAnalysis";
import { analyzeNeutral } from "@/services/analysis/neutralAnalysis";
import { riskJudge } from "@/services/analysis/riskJudge";

// Event Emitter for real-time updates
export const statusEmitter = new EventEmitter();
statusEmitter.setMaxListeners(100);

// Helper function to get report from workflow by analysisType
export function getReportFromWorkflow(workflow: any[], analysisType: string, round?: number): any {
    const step = workflow.find((s) => {
        if (s.analysisType !== analysisType) return false;
        if (round !== undefined && s.params?.round !== round) return false;
        return true;
    });
    return step?.report;
}

// Helper function to construct debate history from workflow
export function getDebateHistory(workflow: any[], types: string[]): string {
    const history: string[] = [];
    const completedSteps = workflow.filter((s) => types.includes(s.analysisType) && s.status === "completed" && s.report);
    for (const step of completedSteps) {
        const roundStr = step.params?.round ? `Round ${step.params.round}` : "";
        const speaker = step.analysisType.charAt(0).toUpperCase() + step.analysisType.slice(1);
        history.push(`${roundStr ? roundStr + " - " : ""}${speaker}: ${step.report.content}`);
    }
    return history.length > 0 ? history.join("\n\n") : "無辯論歷史";
}

// Helper function to get the latest report content for a specific type
export function getLatestReportContent(workflow: any[], type: string): string {
    const steps = workflow.filter((s) => s.analysisType === type && s.status === "completed" && s.report);
    if (steps.length === 0) return "無";
    const lastStep = steps[steps.length - 1];
    return lastStep.report.content;
}

// Helper to generate workflow steps
export function generateWorkflow(marketType: string): WorkflowStep[] {
    const steps: WorkflowStep[] = [];

    // Handler mapping for each analysis type
    const handlers: Record<string, (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>> = {
        market: analyzeMarket,
        news: analyzeNews,
        fundamentals: analyzeFundamentals,
        bull: analyzeBull,
        bear: analyzeBear,
        research_manager: researchManager,
        trader: trader,
        risky: analyzeRisky,
        safe: analyzeSafe,
        neutral: analyzeNeutral,
        risk_judge: riskJudge,
    };

    // Step 1: Market Analysis
    steps.push({
        id: "market",
        label: "Market Analysis",
        description: "Analyzing market data and trends",
        analysisType: "market",
        params: { modelType: "quick" },
        handler: handlers.market,
    });

    // Step 2: News Analysis
    steps.push({
        id: "news",
        label: "News Analysis",
        description: "Analyzing latest news and sentiment",
        analysisType: "news",
        params: { modelType: "quick" },
        handler: handlers.news,
    });

    // Step 3: Fundamentals Analysis
    steps.push({
        id: "fundamentals",
        label: "Fundamentals",
        description: "Analyzing financial statements",
        analysisType: "fundamentals",
        params: { modelType: "quick" },
        handler: handlers.fundamentals,
    });

    // Step 4: Bull/Bear Debate (multiple rounds)
    for (let round = 1; round <= MAX_DEBATE_ROUNDS; round++) {
        steps.push({
            id: `bull_round_${round}`,
            label: `Bull Analysis Round ${round}`,
            description: `Generating bullish arguments (Round ${round})`,
            analysisType: "bull",
            params: { round, modelType: "quick" },
            handler: handlers.bull,
        });
        steps.push({
            id: `bear_round_${round}`,
            label: `Bear Analysis Round ${round}`,
            description: `Generating bearish arguments (Round ${round})`,
            analysisType: "bear",
            params: { round, modelType: "quick" },
            handler: handlers.bear,
        });
    }

    // Step 5: Research Manager
    steps.push({
        id: "research_manager",
        label: "Research Manager",
        description: "Synthesizing research",
        analysisType: "research_manager",
        params: { modelType: "deep" },
        handler: handlers.research_manager,
    });

    // Step 6: Trader Decision
    steps.push({
        id: "trader",
        label: "Trader Decision",
        description: "Making trading decisions",
        analysisType: "trader",
        params: { modelType: "deep" },
        handler: handlers.trader,
    });

    // Step 7: Risk Analysis Debate (multiple rounds)
    for (let round = 1; round <= MAX_RISK_DEBATE_ROUNDS; round++) {
        steps.push({
            id: `risky_round_${round}`,
            label: `Risky Analyst Round ${round}`,
            description: `High risk perspective (Round ${round})`,
            analysisType: "risky",
            params: { round, modelType: "quick" },
            handler: handlers.risky,
        });
        steps.push({
            id: `safe_round_${round}`,
            label: `Safe Analyst Round ${round}`,
            description: `Low risk perspective (Round ${round})`,
            analysisType: "safe",
            params: { round, modelType: "quick" },
            handler: handlers.safe,
        });
        steps.push({
            id: `neutral_round_${round}`,
            label: `Neutral Analyst Round ${round}`,
            description: `Balanced perspective (Round ${round})`,
            analysisType: "neutral",
            params: { round, modelType: "quick" },
            handler: handlers.neutral,
        });
    }

    // Step 8: Risk Judge Final Decision
    steps.push({
        id: "risk_judge",
        label: "Risk Judge",
        description: "Final risk assessment",
        analysisType: "risk_judge",
        params: { modelType: "deep" },
        handler: handlers.risk_judge,
    });

    return steps.map((step) => ({ ...step, status: "idle", updatedAt: undefined, report: undefined as AnalysisResult | undefined })) as WorkflowStep[];
}

// Background analysis processing function
export async function processAnalysis(requestId: string, ticker: string, date: string, marketType: string): Promise<void> {
    const startTime = Date.now();
    const tokenTracker = new TokenTracker();

    try {
        console.log(`🚀 [${requestId}] Starting background analysis for ${ticker} on ${date}`);

        // Update status to processing
        await updateRequestStatus(requestId, { tokenUsage: tokenTracker.get(), payload: { ticker, date, marketType } });

        // Get market config
        const marketConfig = MARKET_CONFIGS[marketType as MarketType];

        // Create LLM instances
        const quickThinkingLLM = createQuickThinkingLLM();
        const deepThinkingLLM = createDeepThinkingLLM();

        // Generate workflow
        const workflow = generateWorkflow(marketType);

        // Initialize Context
        const context: AnalysisContext = {
            ticker,
            date,
            marketConfig,
            requestId,
            tokenTracker,
            workflow, // Add workflow to context
            llm: {
                quick: quickThinkingLLM,
                deep: deepThinkingLLM,
            },
        };

        // Execute Workflow
        for (const step of workflow) {
            console.log(`▶️ Executing step: ${step.label} (${step.analysisType})`);

            // Update step status to processing
            await updateRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "processing",
                tokenUsage: tokenTracker.get(),
            });

            // Execute the step's handler
            const report = await step.handler(context, step);

            // Update step status to completed with report
            await updateRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "completed",
                report: report,
                tokenUsage: tokenTracker.get(),
            });

            // Update in-memory workflow step so subsequent handlers can access the report
            step.report = report;
            step.status = "completed";
        }

        // Complete
        const duration = Date.now() - startTime;
        await updateRequestStatus(requestId, { tokenUsage: tokenTracker.get(), payload: { duration, ticker, date } });

        console.log(`✅ [${requestId}] Analysis completed successfully in ${duration}ms`);
    } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`❌ [${requestId}] Analysis failed after ${duration}ms:`, error);
        await updateRequestStatus(requestId, { error: (error as Error).message, tokenUsage: tokenTracker.get() });
    }
}

export async function saveReportDual(requestId: string | undefined, marketType: string, ticker: string, date: string, analysisType: string, result: AnalysisResult, round?: number): Promise<void> {
    try {
        // 如果有 requestId，保存到 MongoDB
        if (requestId) {
            const reportData = {
                requestId,
                ticker,
                date,
                marketType,
                analysisType,
                content: result.content,
                proposal: result.proposal,
                riskLevel: result.riskLevel,
                metadata: result.metadata,
                rawData: result.rawData || {},
                round: round || null,
            };

            await Report.findOneAndUpdate({ requestId, analysisType, round: round || null }, reportData, { upsert: true, new: true });
            console.log(`💾 Saved ${analysisType} report to MongoDB for request ${requestId}`);
        }

        // 總是保存到文件快取（包含 marketType）
        saveCachedAnalysis(marketType, ticker, date, analysisType, result, round);
    } catch (error) {
        console.error(`❌ Failed to save ${analysisType} report:`, error);
        // 即使失敗，也嘗試保存到文件作為備用
        saveCachedAnalysis(marketType, ticker, date, analysisType, result, round);
    }
}

async function updateRequestStatus(
    requestId: string,
    options: {
        stepId?: string; // workflow step ID to update
        stepStatus?: string; // new status for the step (idle/processing/completed/failed)
        report?: any; // analysis result to store in workflow step
        round?: number; // debate round number (for bull/bear/risk debates)
        error?: string;
        tokenUsage?: TokenUsage;
        payload?: any;
    }
): Promise<void> {
    try {
        // Fetch current request to get workflow
        const request = await Request.findOne({ requestId });
        if (!request) {
            console.warn(`⚠️ Request ${requestId} not found, creating new one`);
        }

        let workflow = request?.workflow || [];
        let overallStatus = request?.status || "processing";
        let progress = request?.progress || 0;

        // Update specific workflow step if stepId provided
        if (options.stepId && workflow.length > 0) {
            const stepIndex = workflow.findIndex((s: any) => s.id === options.stepId);
            if (stepIndex !== -1) {
                if (options.stepStatus) {
                    workflow[stepIndex].status = options.stepStatus;
                }
                if (options.report !== undefined) {
                    workflow[stepIndex].report = options.report;
                }
                workflow[stepIndex].updatedAt = new Date();
                console.log(`📝 Updated workflow step: ${options.stepId} → ${options.stepStatus}${options.report ? " (with report)" : ""}`);
            }
        }

        // Auto-calculate progress based on completed steps
        if (workflow.length > 0) {
            const completedSteps = workflow.filter((s: any) => s.status === "completed").length;
            progress = Math.round((completedSteps / workflow.length) * 100);
        }

        // Auto-determine overall status
        if (workflow.length > 0) {
            const allCompleted = workflow.every((s: any) => s.status === "completed");
            const anyFailed = workflow.some((s: any) => s.status === "failed");

            if (anyFailed) {
                overallStatus = "failed";
            } else if (allCompleted) {
                overallStatus = "completed";
            } else {
                overallStatus = "processing";
            }
        }

        // Prepare update data
        const updateData: any = {
            status: overallStatus,
            progress,
            error: options.error || "",
            workflow,
            updatedAt: new Date(),
        };

        // Update tokenUsage if provided
        if (options.tokenUsage) {
            updateData.tokenUsage = options.tokenUsage;
        }

        // Update in MongoDB
        await Request.findOneAndUpdate({ requestId }, updateData, { upsert: true, new: true });
        console.log(`📊 Updated request ${requestId}: ${overallStatus} (${progress}%) ${options.tokenUsage ? `| Tokens: ${options.tokenUsage.totalTokens}` : ""}`);

        // Emit real-time SSE event
        statusEmitter.emit(`status:${requestId}`, {
            requestId,
            status: overallStatus,
            progress,
            round: options.round, // Include debate round number if provided
            error: updateData.error,
            tokenUsage: options.tokenUsage,
            data: options.payload, // Include the payload data (reports, etc.)
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error(`❌ Failed to update request status in MongoDB:`, error);
    }
}