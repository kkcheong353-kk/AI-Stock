import { EventEmitter } from "events";
import { TokenUsage, MarketType, MarketContext } from "@/types";
import { Request, Report } from "@/models";

// Event Emitter for real-time updates
export const statusEmitter = new EventEmitter();
statusEmitter.setMaxListeners(100);

export async function updateRequestStatus(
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
                // if (options.report !== undefined) {
                //     workflow[stepIndex].report = options.report;
                // }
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
            data: {
                ...options.payload, // Include the payload data for extensibility
                report: options.report, // Include report for real-time frontend updates
            },
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error(`❌ Failed to update request status in MongoDB:`, error);
    }
}
