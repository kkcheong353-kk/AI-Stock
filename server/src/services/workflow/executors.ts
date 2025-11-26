import { AnalysisContext, TokenUsage, MarketType, WorkflowStep, MarketContext } from "@/types";
import { TokenTracker } from "@/utils";
import { MARKET_CONFIGS, createQuickThinkingLLM, createDeepThinkingLLM } from "@/config";

import { generateWorkflow } from "./generators";
import { updateRequestStatus } from "./managers";

// Background analysis processing function
export async function processAnalysis(requestId: string, ticker: string, analysisTime: Date, marketContext: MarketContext, workflow: WorkflowStep[]): Promise<void> {
    const startTime = Date.now();
    const tokenTracker = new TokenTracker();

    try {
        console.log(`🚀 [${requestId}] Starting background analysis for ${ticker} at ${analysisTime.toISOString()} (${marketContext.marketType})`);

        // Update status to processing
        await updateRequestStatus(requestId, { tokenUsage: tokenTracker.get(), payload: { ticker, date: analysisTime.toISOString(), marketType: marketContext.marketType } });

        // Get market config
        const marketConfig = MARKET_CONFIGS[marketContext.marketType];

        // Create LLM instances (using getLLM helper if available, or create directly)
        // Assuming getLLM wraps createQuickThinkingLLM/createDeepThinkingLLM or similar logic
        // If getLLM is not available, we use the create functions directly.
        // Based on previous context, ctx.llm expects { quick: any, deep: any }

        const quickThinkingLLM = createQuickThinkingLLM();
        const deepThinkingLLM = createDeepThinkingLLM();

        // Initialize Context
        const context: AnalysisContext = {
            ticker,
            analysisTime,
            marketConfig,
            market: marketContext, // Nested MarketContext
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
        await updateRequestStatus(requestId, { tokenUsage: tokenTracker.get(), payload: { duration, ticker, date: analysisTime.toISOString() } });

        console.log(`✅ [${requestId}] Analysis completed successfully in ${duration}ms`);
    } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`❌ [${requestId}] Analysis failed after ${duration}ms:`, error);
        await updateRequestStatus(requestId, { error: (error as Error).message, tokenUsage: tokenTracker.get() });
    }
}
