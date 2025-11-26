import { EventEmitter } from "events";
import { TokenUsage, MarketType } from "@/types";
import { Request, Report } from "@/models";
import { saveCachedAnalysis } from "@/utils/fileUtils";
import { getMarketPhase, formatHourMinute, formatDateToString } from "@/utils/helpers";
import { MARKET_CHARACTERISTICS } from "@/config/marketConfigs";

// Event Emitter for real-time updates
export const statusEmitter = new EventEmitter();
statusEmitter.setMaxListeners(100);

export async function saveReportDual(requestId: string | undefined, marketType: MarketType, ticker: string, analysisTime: Date, analysisType: string, result: any, round?: number): Promise<void> {
    try {
        const { phase, tradingDate, tradingDateStr, marketDate, marketDateStr } = getMarketPhase(marketType, analysisTime);
        const phaseTimestamp = formatHourMinute(analysisTime, MARKET_CHARACTERISTICS[marketType].timezone);

        // 如果有 requestId，保存到 MongoDB
        if (requestId) {
            const reportData = {
                requestId,
                ticker,
                tradingDate, // Standardized Date (UTC 00:00:00)
                tradingDateStr, // Standardized YYYY-MM-DD
                marketDate, // Local market time (Date object)
                marketDateStr, // Local market time YYYY-MM-DD HH:mm:ss
                marketType,
                marketPhase: phase,
                phaseTimestamp,
                analysisType,
                content: result.content,
                proposal: result.proposal,
                riskLevel: result.riskLevel,
                metadata: result.metadata,
                rawData: result.rawData || {},
                round: round || null,
            };

            await Report.findOneAndUpdate({ requestId, analysisType, round: round || null }, reportData, { upsert: true, new: true });
            console.log(`💾 Saved ${analysisType} report to MongoDB for request ${requestId} (Phase: ${phase})`);
        }

        // 總是保存到文件快取（包含 marketType）
        saveCachedAnalysis(marketType, ticker, analysisTime, analysisType, result, round);
    } catch (error) {
        console.error(`❌ Failed to save ${analysisType} report:`, error);
        // 即使失敗，也嘗試保存到文件作為備用
        saveCachedAnalysis(marketType, ticker, analysisTime, analysisType, result, round);
    }
}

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
