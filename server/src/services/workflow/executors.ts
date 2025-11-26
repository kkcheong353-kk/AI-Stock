import { AnalysisContext, TokenUsage, MarketType, WorkflowStep, MarketContext } from "@/types";
import { TokenTracker } from "@/utils";
import { createQuickThinkingLLM, createDeepThinkingLLM } from "@/config";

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

        // Create LLM instances
        const quickThinkingLLM = createQuickThinkingLLM();
        const deepThinkingLLM = createDeepThinkingLLM();

        // Initialize Context
        const context: AnalysisContext = {
            ticker,
            analysisTime,
            market: marketContext, // Contains config, characteristics, phase, dates, etc.
            requestId,
            tokenTracker,
            workflow,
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
