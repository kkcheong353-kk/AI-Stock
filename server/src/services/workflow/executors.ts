import { AnalysisContext, TokenUsage, MarketType, WorkflowStep, MarketContext } from "@/types";
import { TokenTracker } from "@/utils";
import { createQuickThinkingLLM, createDeepThinkingLLM } from "@/config";

import { generateWorkflow } from "./generators";
import { updateAnalysisRequestStatus } from "./managers";

// Background analysis processing function
export async function processAnalysis(requestId: string, ticker: string, analysisTime: Date, marketContext: MarketContext, workflow: WorkflowStep[]): Promise<void> {
    const startTime = Date.now();
    const tokenTracker = new TokenTracker();

    try {
        console.log(`🚀 [${requestId}] Starting background analysis for ${ticker} at ${analysisTime.toISOString()} (${marketContext.marketType})`);

        // Update status to processing
        await updateAnalysisRequestStatus(requestId, {
            duration: Date.now() - startTime,
            tokenUsage: tokenTracker.get(),
            payload: { ticker, date: analysisTime.toISOString(), marketType: marketContext.marketType },
            startTime: new Date(),
        });

        // Create LLM instances
        const quickThinkingLLM = await createQuickThinkingLLM();
        const deepThinkingLLM = await createDeepThinkingLLM();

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
            await updateAnalysisRequestStatus(requestId, {
                stepId: step.id,
                stepStatus: "processing",
                duration: Date.now() - startTime,
                tokenUsage: tokenTracker.get(),
            });

            try {
                // Execute the step's handler
                const report = await step.handler(context, step);

                // Update step status to completed with report
                await updateAnalysisRequestStatus(requestId, {
                    stepId: step.id,
                    stepStatus: "completed",
                    report: report,
                    duration: Date.now() - startTime,
                    tokenUsage: tokenTracker.get(),
                });

                // Update in-memory workflow step so subsequent handlers can access the report
                step.report = report;
                step.status = "completed";
            } catch (stepError) {
                console.error(`❌ Step ${step.id} (${step.label}) failed:`, stepError);

                // Update step status to failed
                await updateAnalysisRequestStatus(requestId, {
                    stepId: step.id,
                    stepStatus: "failed",
                    error: (stepError as Error).message,
                    duration: Date.now() - startTime,
                    tokenUsage: tokenTracker.get(),
                });

                // Update in-memory workflow step
                step.status = "failed";

                // Re-throw to stop the entire analysis
                throw stepError;
            }
        }

        // Complete - send final finish event with all data
        await updateAnalysisRequestStatus(requestId, {
            eventType: "finish",
            tokenUsage: tokenTracker.get(),
            duration: Date.now() - startTime,
        });

        console.log(`✅ [${requestId}] Analysis completed successfully in ${Date.now() - startTime}ms`);
    } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`❌ [${requestId}] Analysis failed after ${duration}ms:`, error);
        await updateAnalysisRequestStatus(requestId, { eventType: "error", error: (error as Error).message, duration: Date.now() - startTime, tokenUsage: tokenTracker.get() });
    }
}
