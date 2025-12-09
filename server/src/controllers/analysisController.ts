import { Request, Response, NextFunction } from "express";
import { AnalysisRequest, AnalysisReport } from "@/models";
import { processAnalysis, generateWorkflow, statusEmitter, updateAnalysisRequestStatus } from "@/services/workflow";
import { generateRequestId } from "@/utils/helpers";
import { getMarketPhase } from "@/utils/marketConfigHelper";
import { MarketType } from "@/types";
import { BadRequestError, NotFoundError, InternalServerError } from "@/utils/errors";

/**
 * Start a new analysis
 */
export const startAnalysis = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { ticker, date, marketType } = req.body;
        const userId = req.user!.userId; // From auth middleware

        if (!ticker || !date || !marketType) {
            console.warn(`⚠️ Missing required parameters: ticker=${ticker}, date=${date}, marketType=${marketType}`);
            throw new BadRequestError("Ticker, date, and marketType are required");
        }

        // Validate market type
        if (!Object.values(MarketType).includes(marketType as any)) {
            console.warn(`⚠️ Invalid market type: ${marketType}`);
            throw new BadRequestError("Invalid market type");
        }

        const analysisDate = new Date(date);
        if (isNaN(analysisDate.getTime())) {
            throw new BadRequestError("Invalid date format");
        }

        // Generate initial workflow and market context
        const marketContext = await getMarketPhase(marketType, analysisDate);

        const requestId = generateRequestId();
        console.log(`📥 [${requestId}] Received analyze request for ${ticker} on ${date} (market: ${marketType})`);

        // 1. Generate Workflow
        const workflow = await generateWorkflow(marketType);

        // 2. Create Request Record
        const analysisRequest = new AnalysisRequest({
            requestId,
            userId,
            ticker,
            date: analysisDate,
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

        await analysisRequest.save();

        // 3. Start Background Processing (fire and forget)
        // Start workflow asynchronously
        processAnalysis(requestId, ticker, analysisDate, marketContext, workflow);

        // 4. Return Request ID immediately
        res.json({
            success: true,
            message: "Analysis started",
            data: {
                requestId,
                status: "pending",
                workflow, // Return initial workflow
            },
        });
    } catch (error) {
        console.error("Start analysis error:", error);
        next(error);
    }
};

/**
 * Get SSE Status Stream
 * (Auth check is done in middleware)
 */
export const getStatusStream = async (req: Request, res: Response, next: NextFunction) => {
    const { requestId } = req.params;

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();

    console.log(`🔌 [${requestId}] Client connected to SSE stream`);

    // 心跳機制: 每 30 秒發送一次心跳以保持連接活躍
    const heartbeatInterval = setInterval(() => {
        res.write(`:heartbeat\n\n`); // SSE 註釋格式,不會觸發前端 onmessage
    }, 30000); // 30 秒

    try {
        // 1. Query current Request state
        const request = await AnalysisRequest.findOne({ requestId });

        if (!request) {
            clearInterval(heartbeatInterval);
            res.write(`data: ${JSON.stringify({ type: "error", error: "Request not found" })}\n\n`);
            res.end();
            return;
        }

        // 2. Collect all report IDs from workflow
        const reportIds = request.workflow.map((step: any) => step.reportId).filter((id: any) => id);

        // 3. Query all related Reports in one go
        const reports = await AnalysisReport.find({ _id: { $in: reportIds } });

        // 4. Merge workflow with reports
        const workflowWithReports = request.workflow.map((step: any) => {
            // 使用 ObjectId.equals() 進行嚴格的 ObjectId 比對
            const report = step.reportId ? reports.find((r) => r._id.equals(step.reportId)) : null;
            // const report = step.reportId ? reports.find((r) => r._id.toString() === step.reportId.toString()) : null;
            // console.log("report", JSON.stringify(report));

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
            clearInterval(heartbeatInterval);
            setTimeout(() => res.end(), 1000);
            return;
        }

        // 6. Register listener for subsequent updates
        const listener = (data: any) => {
            res.write(`data: ${JSON.stringify(data)}\n\n`);

            // Close connection when receiving finish or error event
            if (data.type === "finish" || data.type === "error") {
                setTimeout(() => {
                    statusEmitter.off(`status:${requestId}`, listener);
                    clearInterval(heartbeatInterval);
                    res.end();
                }, 1000);
            }
        };

        statusEmitter.on(`status:${requestId}`, listener);

        // 7. Clean up on close
        req.on("close", () => {
            console.log(`🔌 [${requestId}] Client disconnected from SSE stream`);
            statusEmitter.off(`status:${requestId}`, listener);
            clearInterval(heartbeatInterval);
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to get status:`, error);
        clearInterval(heartbeatInterval);
        // For SSE, we can't use next(error) effectively if headers are sent
        // But if headers aren't sent, we could.
        // Here we just write error to stream as we likely already sent headers
        res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to get status" })}\n\n`);
        res.end();
    }
};

/**
 * Get SSE Stream for All User Requests
 * Pushes real-time updates for all of user's analysis requests
 */
export const getUserRequestsStream = async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const role = req.user!.role; // From auth middleware

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();

    console.log(`🔌 [User:${userId}|${role}] Client connected to user requests SSE stream`);

    // Heartbeat to keep connection alive
    const heartbeatInterval = setInterval(() => {
        res.write(`:heartbeat\n\n`);
    }, 30000); // 30 seconds

    try {
        // 1. Send initial state of all user's requests
        const query: any = { isDeleted: false };
        if (role === "user") {
            query.userId = userId;
        }

        const requests = await AnalysisRequest.find(query).sort({ createdAt: -1 });

        res.write(
            `data: ${JSON.stringify({
                type: "initial",
                requests: requests.map((r) => ({
                    requestId: r.requestId,
                    userId: r.userId,
                    ticker: r.ticker,
                    tradingDateStr: r.tradingDateStr,
                    marketType: r.marketType,
                    status: r.status,
                    progress: r.progress,
                    proposal: r.proposal,
                    riskLevel: r.riskLevel,
                    error: r.error,
                    createdAt: r.createdAt,
                    // Include any other necessary fields
                })),
            })}\n\n`
        );

        // 2. Listen for updates to user's requests
        const listener = (data: any) => {
            // Send update if user is admin OR if update belongs to this user
            if (role === "admin" || (data.userId && data.userId.toString() === userId.toString())) {
                res.write(`data: ${JSON.stringify(data)}\n\n`);
            }
        };

        statusEmitter.on("user:request:update", listener);

        // 3. Clean up on disconnect
        req.on("close", () => {
            console.log(`🔌 [User:${userId}] Client disconnected from user requests SSE stream`);
            statusEmitter.off("user:request:update", listener);
            clearInterval(heartbeatInterval);
        });
    } catch (error) {
        console.error(`❌ [User:${userId}] Failed to setup user requests stream:`, error);
        clearInterval(heartbeatInterval);
        res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to setup stream" })}\n\n`);
        res.end();
    }
};

/**
 * Get Analysis Requests
 */
export const getRequests = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.userId;
        const role = req.user!.role;

        let query: any = { isDeleted: false }; // Filter out deleted requests

        // Regular users only see their own requests
        if (role === "user") {
            query.userId = userId;
        }
        // Admin sees all (or we can filter if needed)

        const requests = await AnalysisRequest.find(query).sort({ createdAt: -1 });

        res.json({
            success: true,
            data: requests,
        });
    } catch (error) {
        console.error("Get requests error:", error);
        next(error);
    }
};

/**
 * Retry Analysis
 */
export const retryAnalysis = async (req: Request, res: Response, next: NextFunction) => {
    const { requestId } = req.params;
    try {
        // Auth middleware already checked ownership

        console.log(`🔄 [${requestId}] Received retry request`);

        const request = await AnalysisRequest.findOne({ requestId });
        if (!request) {
            throw new NotFoundError("Request not found");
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
        const newWorkflow = await generateWorkflow(marketType);
        request.workflow = newWorkflow as any; // Cast to any to avoid Mongoose DocumentArray type mismatch

        // 4. Save reset request
        await request.save();

        // 5. Re-calculate context (in case date/phase changed - though unlikely for retry, good practice)
        // User instruction: Use createdAt as it preserves the original request timestamp with precision
        if (!request.createdAt) {
            throw new InternalServerError("Request missing creation time (createdAt)");
        }
        const analysisTime = request.createdAt;
        const marketContext = await getMarketPhase(marketType, analysisTime);

        // 6. Start Background Processing
        processAnalysis(requestId, request.ticker, request.date, marketContext, newWorkflow);

        // 7. Return success immediately
        res.json({
            success: true,
            message: "Analysis retried",
            data: {
                requestId,
                status: "pending",
                workflow: newWorkflow,
            },
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to retry analysis:`, error);
        next(error);
    }
};

/**
 * Delete Analysis Request
 */
export const deleteRequest = async (req: Request, res: Response, next: NextFunction) => {
    const { requestId } = req.params;
    try {
        // Auth middleware already checked ownership

        // 查找請求(只查詢未刪除的)
        const request = await AnalysisRequest.findOne({
            requestId,
            isDeleted: false,
        });

        if (!request) {
            throw new NotFoundError("Request not found or already deleted");
        }

        // Soft delete: 同時設定兩個欄位
        request.isDeleted = true;
        request.deletedAt = new Date();
        await request.save();

        console.log(`🗑️ [${requestId}] Request soft deleted at ${request.deletedAt}`);

        res.json({
            success: true,
            message: "Request deleted successfully",
            data: {
                requestId,
            },
        });
    } catch (error) {
        console.error(`❌ [${requestId}] Failed to delete request:`, error);
        next(error);
    }
};

/**
 * Get All Requests (Admin)
 */
export const getAllRequestsForAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const requests = await AnalysisRequest.find({ isDeleted: false }).populate("userId", "username email").sort({ createdAt: -1 });

        res.json({
            success: true,
            data: requests,
        });
    } catch (error) {
        console.error("Get all requests error:", error);
        next(error);
    }
};
