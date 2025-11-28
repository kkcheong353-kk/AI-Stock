import { Request, Response } from "express";
import * as crypto from "crypto";
import { AnalysisRequest, AnalysisReport } from "@/models";
import { generateWorkflow, processAnalysis, statusEmitter } from "@/services/workflow";
import { MarketType } from "@/types";
import { updateAnalysisRequestStatus } from "@/services/workflow/managers";
import { getMarketPhase } from "@/utils/helpers";

export const analyzeRequest = async (req: Request, res: Response) => {
    const { ticker, date, marketType } = req.body as {
        ticker?: string;
        date?: string;
        marketType?: string;
    };

    if (!ticker || !date || !marketType) {
        console.warn(`⚠️ Missing required parameters: ticker=${ticker}, date=${date}, marketType=${marketType}`);
        return res.status(400).json({ error: "Ticker, date, and marketType are required" });
    }

    // Validate market type
    if (!Object.values(MarketType).includes(marketType as MarketType)) {
        console.warn(`⚠️ Invalid market type: ${marketType}`);
        return res.status(400).json({ error: "Invalid market type" });
    }

    // Generate unique request ID
    const requestId = crypto.randomUUID();
    console.log(`📥 [${requestId}] Received analyze request for ${ticker} on ${date} (market: ${marketType})`);

    try {
        // Parse date string to Date object
        const analysisTime = new Date(date);
        if (isNaN(analysisTime.getTime())) {
            res.status(400).json({ error: "Invalid date format" });
            return;
        }

        // Calculate trading date based on market phase logic
        const marketContext = getMarketPhase(marketType as MarketType, analysisTime);

        // 1. Generate Workflow
        const workflow = generateWorkflow(marketType as MarketType);

        // 2. Create Request Record
        await AnalysisRequest.create({
            requestId,
            ticker,
            tradingDate: marketContext.tradingDate, // Standardized Date (UTC 00:00:00)
            tradingDateStr: marketContext.tradingDateStr, // Standardized YYYY-MM-DD
            marketDate: marketContext.marketDate, // Local market time (Date object)
            marketDateStr: marketContext.marketDateStr, // Local market time YYYY-MM-DD
            marketType,
            marketPhase: marketContext.phase,
            status: "pending",
            progress: 0,
            workflow,
        });

        // 3. Start Background Processing (fire and forget)
        processAnalysis(requestId, ticker, analysisTime, marketContext, workflow).catch((err) => {
            console.error(`❌ [${requestId}] Background processing failed:`, err);
            updateAnalysisRequestStatus(requestId, { error: err.message, stepStatus: "failed" });
        });

        // 4. Return Request ID immediately
        res.json({
            requestId,
            message: "Analysis started. Use GET /status/:requestId to check progress.",
            status: "pending",
            workflow,
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to start analysis:`, error);
        res.status(500).json({ error: "Failed to start analysis" });
    }
};

export const getStatusStream = async (req: Request, res: Response) => {
    const { requestId } = req.params;

    // SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    console.log(`🔌 [${requestId}] Client connected to SSE stream`);

    try {
        // 1. Query current Request state
        const request = await AnalysisRequest.findOne({ requestId });

        if (!request) {
            res.write(
                `data: ${JSON.stringify({
                    type: "error",
                    error: "Request not found",
                })}\n\n`
            );
            res.end();
            return;
        }

        // 2. Collect all report IDs from workflow
        const reportIds = request.workflow.map((step: any) => step.reportId).filter((id: any) => id); // Filter out null/undefined

        // 3. Query all related Reports in one go
        const reports = await AnalysisReport.find({ _id: { $in: reportIds } });

        // 4. Merge workflow with reports
        const workflowWithReports = request.workflow.map((step: any) => {
            const report = step.reportId ? reports.find((r) => r._id.toString() === step.reportId) : null;

            return {
                ...step.toObject(),
                report: report
                    ? {
                          content: report.content,
                          proposal: report.proposal,
                          riskLevel: report.riskLevel,
                          metadata: report.metadata,
                          rawData: report.rawData,
                      }
                    : null,
            };
        });

        // 4. Send initial state
        res.write(
            `data: ${JSON.stringify({
                type: "initial",
                requestId,
                status: request.status,
                progress: request.progress,
                workflow: workflowWithReports,
                tokenUsage: request.tokenUsage,
                duration: request.duration,
                error: request.error,
                timestamp: new Date().toISOString(),
                // 整合請求資訊到主要物件中
                ticker: request.ticker,
                tradingDateStr: request.tradingDateStr,
                marketType: request.marketType,
                proposal: request.proposal,
                riskLevel: request.riskLevel,
                createdAt: request.createdAt?.toISOString(),
            })}\n\n`
        );

        // 5. If already completed/failed, close connection
        if (request.status === "completed" || request.status === "failed") {
            console.log(`✅ [${requestId}] Request already ${request.status}, closing SSE`);
            setTimeout(() => res.end(), 1000);
            return;
        }

        // 6. Register listener for subsequent updates
        const listener = (data: any) => {
            res.write(`data: ${JSON.stringify(data)}\n\n`);

            // Close connection when receiving finish or error event
            if (data.type === "finish" || data.type === "error") {
                setTimeout(() => res.end(), 1000);
            }
        };

        statusEmitter.on(`status:${requestId}`, listener);

        // 7. Cleanup
        req.on("close", () => {
            console.log(`🔌 [${requestId}] Client disconnected from SSE stream`);
            statusEmitter.off(`status:${requestId}`, listener);
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to get status:`, error);
        res.write(
            `data: ${JSON.stringify({
                type: "error",
                error: "Failed to get status",
            })}\n\n`
        );
        res.end();
    }
};

/**
 * 獲取所有歷史查詢記錄
 * GET /requests
 */
export const getRequests = async (req: Request, res: Response) => {
    try {
        // 查詢所有請求記錄，按創建時間降序排列 (過濾已刪除的記錄)
        const analysisRequests = await AnalysisRequest.find({ isDeleted: false }).sort({ createdAt: -1 }).select({
            requestId: 1,
            ticker: 1,
            tradingDateStr: 1,
            marketType: 1,
            marketPhase: 1,
            status: 1,
            progress: 1,
            createdAt: 1,
            proposal: 1,
            riskLevel: 1,
            _id: 0, // 不返回 MongoDB 的 _id 字段
        });

        // 格式化數據以匹配前端接口
        const formattedAnalysisRequests = analysisRequests.map((analysisRequest) => ({
            requestId: analysisRequest.requestId,
            ticker: analysisRequest.ticker,
            tradingDateStr: analysisRequest.tradingDateStr,
            marketType: analysisRequest.marketType,
            marketPhase: analysisRequest.marketPhase,
            status: analysisRequest.status,
            progress: analysisRequest.progress || 0,
            createdAt: analysisRequest.createdAt?.toISOString() || null,
            proposal: analysisRequest.proposal,
            riskLevel: analysisRequest.riskLevel,
        }));

        res.json({
            success: true,
            data: formattedAnalysisRequests,
            count: formattedAnalysisRequests.length,
        });
    } catch (error) {
        console.error("獲取歷史查詢記錄失敗:", error);
        res.status(500).json({
            success: false,
            message: "獲取歷史記錄失敗",
            error: process.env.NODE_ENV === "development" ? (error as Error).message : undefined,
        });
    }
};

export const retryRequest = async (req: Request, res: Response) => {
    const { requestId } = req.params;

    console.log(`🔄 [${requestId}] Received retry request`);

    try {
        // 1. Find existing request
        const request = await AnalysisRequest.findOne({ requestId, isDeleted: false });

        if (!request) {
            console.warn(`⚠️ [${requestId}] Request not found for retry`);
            return res.status(404).json({ error: "Request not found" });
        }

        // 2. Reset status and error
        request.status = "pending";
        request.error = undefined;
        request.progress = 0;
        request.startTime = new Date(); // Reset start time
        request.duration = null as any; // Reset duration

        // 3. Regenerate workflow (to reset step statuses)
        // Note: We regenerate to ensure fresh state, but processAnalysis will hit cache for completed steps
        const marketType = request.marketType as MarketType;
        const newWorkflow = generateWorkflow(marketType);
        request.workflow = newWorkflow as any; // Cast to any to avoid Mongoose DocumentArray type mismatch

        // 4. Save reset request
        await request.save();

        // 5. Re-calculate context (in case date/phase changed - though unlikely for retry, good practice)
        // User instruction: Use createdAt as it preserves the original request timestamp with precision
        if (!request.createdAt) {
            throw new Error("Request missing creation time (createdAt)");
        }
        const analysisTime = request.createdAt;
        const marketContext = getMarketPhase(marketType, analysisTime);

        // 6. Start Background Processing
        processAnalysis(requestId, request.ticker, analysisTime, marketContext, newWorkflow).catch((err) => {
            console.error(`❌ [${requestId}] Background retry processing failed:`, err);
            updateAnalysisRequestStatus(requestId, { error: err.message, stepStatus: "failed" });
        });

        // 7. Return success immediately
        res.json({
            requestId,
            message: "Retry started. Use GET /status/:requestId to check progress.",
            status: "pending",
            workflow: newWorkflow,
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to retry analysis:`, error);
        res.status(500).json({ error: "Failed to retry analysis" });
    }
};

export const deleteRequest = async (req: Request, res: Response) => {
    const { requestId } = req.params;

    try {
        // 查找請求(只查詢未刪除的)
        const request = await AnalysisRequest.findOne({
            requestId,
            isDeleted: false,
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                error: "Request not found or already deleted",
            });
        }

        // Soft delete: 同時設定兩個欄位
        request.isDeleted = true;
        request.deletedAt = new Date();
        await request.save();

        console.log(`🗑️ [${requestId}] Request soft deleted at ${request.deletedAt}`);

        res.json({
            success: true,
            message: "Request deleted successfully",
            requestId,
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to delete request:`, error);
        res.status(500).json({
            success: false,
            error: "Failed to delete request",
        });
    }
};

export const analysisController = {
    analyzeRequest,
    getStatusStream,
    getRequests,
    retryRequest,
    deleteRequest,
};
