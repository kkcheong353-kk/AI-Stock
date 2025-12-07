import { AnalysisContext, TokenUsage, MarketType, WorkflowStep, MarketContext } from "@/types";
import { TokenTracker } from "@/utils";
import { createQuickThinkingLLM, createDeepThinkingLLM } from "@/config";

import { generateWorkflow } from "./generators";
import { updateAnalysisRequestStatus } from "./managers";
import { ApiKeyManager } from "@/services/config/ApiKeyManager";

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

        // Create LLM instances (Initially)
        let quickThinkingData = await createQuickThinkingLLM();
        let deepThinkingData = await createDeepThinkingLLM();

        console.log(`🔧 [${requestId}] Quick LLM: ${quickThinkingData.provider}/${quickThinkingData.model} (Key ID: ${quickThinkingData.keyId})`);
        console.log(`🔧 [${requestId}] Deep LLM: ${deepThinkingData.provider}/${deepThinkingData.model} (Key ID: ${deepThinkingData.keyId})`);

        // Initialize Context
        const context: AnalysisContext = {
            ticker,
            analysisTime,
            market: marketContext, // Contains config, characteristics, phase, dates, etc.
            requestId,
            tokenTracker,
            workflow,
            llm: {
                quick: quickThinkingData.llm,
                deep: deepThinkingData.llm,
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

            // Determine MAX_RETRIES based on active keys
            const availableKeyCount = await ApiKeyManager.getKeyCount("llm", "quick");
            const DEFAULT_MAX_RETRIES = 10;
            // Retry at most the number of available keys (or default limit), whichever is smaller.
            // If we have 3 keys, we might try up to 3 times (total 4 attempts), or just set it to keyCount.
            // Setting it to keyCount ensures we don't retry endlessly if all keys are bad.
            const MAX_RETRIES = Math.min(Math.max(availableKeyCount, 1), DEFAULT_MAX_RETRIES);

            let retryCount = 0;

            while (true) {
                try {
                    // Execute the step's handler
                    const report = await step.handler(context, step);

                    // Update step status to completed with report
                    await updateAnalysisRequestStatus(requestId, {
                        stepId: step.id,
                        stepStatus: "completed",
                        report: report, // Report might be large, handled by updateAnalysisRequestStatus
                        duration: Date.now() - startTime,
                        tokenUsage: tokenTracker.get(),
                    });

                    // Update in-memory workflow step so subsequent handlers can access the report
                    step.report = report;

                    // Success, break retry loop
                    break;
                } catch (stepError: any) {
                    // Check for LLM API Key errors
                    const errorMessage = stepError?.message || "";
                    const isKeyError =
                        errorMessage.includes("API key not valid") ||
                        errorMessage.includes("API_KEY_INVALID") ||
                        errorMessage.includes("400 Bad Request") ||
                        errorMessage.includes("429 Too Many Requests") ||
                        errorMessage.includes("Quota exceeded");

                    if (isKeyError && retryCount < MAX_RETRIES) {
                        retryCount++;
                        console.warn(`⚠️ [${requestId}] API Key failed in step ${step.id}. Failover attempt ${retryCount}/${MAX_RETRIES}`);
                        // console.warn(`⚠️ Error: ${errorMessage}`);

                        try {
                            // Report both keys as potentially invalid (since we don't know which one failed exactly)
                            // or better, just switch them all.
                            // In a dual-model setup, it's safer to flag both if we can't distinguish,
                            // but usually the error comes from the one being used.

                            // Strategy: Report both current keys as invalid to force rotation.
                            // This might be aggressive but guarantees we move to fresh keys.
                            await ApiKeyManager.reportInvalidKey("llm", quickThinkingData.keyId);
                            if (deepThinkingData.keyId !== quickThinkingData.keyId) {
                                await ApiKeyManager.reportInvalidKey("llm", deepThinkingData.keyId);
                            }

                            console.log(`🔄 [${requestId}] Switching to next available API keys...`);

                            // Re-create LLM instances
                            quickThinkingData = await createQuickThinkingLLM();
                            deepThinkingData = await createDeepThinkingLLM();

                            console.log(`✅ [${requestId}] Switched to new API keys. Quick: ${quickThinkingData.keyId}, Deep: ${deepThinkingData.keyId}`);

                            // Update Context with new LLMs
                            context.llm.quick = quickThinkingData.llm;
                            context.llm.deep = deepThinkingData.llm;

                            // Continue to next loop iteration to retry
                            continue;
                        } catch (failoverError: any) {
                            console.error(`❌ [${requestId}] Failover failed:`, failoverError);
                            // If failover fails (e.g. no more keys), we define final failure below
                        }
                    }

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
