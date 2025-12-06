import { EventEmitter } from "events";
import { TokenUsage, MarketType, MarketContext } from "@/types";
import { AnalysisRequest, AnalysisReport } from "@/models";

// Event Emitter for real-time updates
export const statusEmitter = new EventEmitter();
statusEmitter.setMaxListeners(100);

export async function updateAnalysisRequestStatus(
    requestId: string,
    options: {
        stepId?: string; // workflow step ID to update
        stepStatus?: string; // new status for the step (idle/processing/completed/failed)
        report?: any; // analysis result to store in workflow step
        round?: number; // debate round number (for bull/bear/risk debates)
        error?: string;
        tokenUsage?: TokenUsage;
        duration?: number; // execution duration in milliseconds
        payload?: any;
        eventType?: "update" | "finish" | "error"; // SSE event type
        startTime?: Date;
    }
): Promise<void> {
    try {
        // Fetch current request to get workflow
        const analysisRequest = await AnalysisRequest.findOne({ requestId });
        if (!analysisRequest) {
            console.warn(`⚠️ Request ${requestId} not found, creating new one`);
        }

        let workflow = analysisRequest?.workflow || [];
        let overallStatus = analysisRequest?.status || "processing";
        let progress = analysisRequest?.progress || 0;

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
                // Update proposal and riskLevel for the step
                if (options.report) {
                    if (options.report.proposal) {
                        workflow[stepIndex].proposal = options.report.proposal;
                    }
                    if (options.report.riskLevel !== undefined && options.report.riskLevel !== null) {
                        workflow[stepIndex].riskLevel = options.report.riskLevel;
                    }
                    if (options.report.reportId) {
                        workflow[stepIndex].reportId = options.report.reportId;
                    }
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

        // If all completed, take the proposal and riskLevel from the LAST step
        if (overallStatus === "completed" && workflow.length > 0) {
            const lastStep = workflow[workflow.length - 1];
            if (lastStep.proposal) {
                updateData.proposal = lastStep.proposal;
            }
            if (lastStep.riskLevel !== undefined && lastStep.riskLevel !== null) {
                updateData.riskLevel = lastStep.riskLevel;
            }
        }

        // Update tokenUsage if provided
        if (options.tokenUsage) {
            updateData.tokenUsage = options.tokenUsage;
        }

        // Update duration if provided
        if (options.duration !== undefined) {
            updateData.duration = options.duration;
        }

        // Update startTime if provided
        if (options.startTime !== undefined) {
            updateData.startTime = options.startTime;
        }

        // Update in MongoDB
        const updatedRequest = await AnalysisRequest.findOneAndUpdate({ requestId }, updateData, { upsert: true, new: true });
        console.log(
            `📊 Updated request ${requestId}: ${overallStatus} (${progress}%) ${options.tokenUsage ? `| Tokens: ${options.tokenUsage.totalTokens}` : ""}${
                options.duration ? ` | Duration: ${options.duration}ms` : ""
            }`
        );

        // Emit real-time SSE event
        const eventType = options.eventType || "update";
        const eventData: any = {
            type: eventType,
            requestId,
            status: overallStatus,
            progress,
            stepUpdate: options.stepId
                ? {
                      stepId: options.stepId,
                      stepStatus: options.stepStatus,
                      report: options.report,
                  }
                : undefined,
            tokenUsage: options.tokenUsage,
            duration: options.duration,
            error: updateData.error,
            timestamp: new Date().toISOString(),
        };

        // Add proposal and riskLevel for finish events - get from updated request
        if (eventType === "finish" && overallStatus === "completed") {
            if (updatedRequest?.proposal) {
                eventData.proposal = updatedRequest.proposal;
            }
            if (updatedRequest?.riskLevel !== undefined && updatedRequest?.riskLevel !== null) {
                eventData.riskLevel = updatedRequest.riskLevel;
            }
        }

        statusEmitter.emit(`status:${requestId}`, eventData);

        // Emit user-level event for History page
        statusEmitter.emit("user:request:update", {
            type: "update",
            userId: analysisRequest?.userId, // Include userId for filtering
            requestId,
            ticker: analysisRequest?.ticker,
            tradingDateStr: analysisRequest?.tradingDateStr,
            marketType: analysisRequest?.marketType,
            status: overallStatus,
            progress,
            proposal: updatedRequest?.proposal,
            riskLevel: updatedRequest?.riskLevel,
            error: updateData.error,
            createdAt: analysisRequest?.createdAt,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error(`❌ Failed to update request status in MongoDB:`, error);
    }
}
