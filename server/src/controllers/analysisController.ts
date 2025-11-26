import { Request, Response } from "express";
import * as crypto from "crypto";
import { Request as RequestModel, Report } from "@/models";
import { generateWorkflow, processAnalysis, statusEmitter } from "@/services/workflow";
import { MarketType } from "@/types";
import { updateRequestStatus } from "@/services/workflow/managers";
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
        await RequestModel.create({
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
            updateRequestStatus(requestId, { error: err.message, stepStatus: "failed" });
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
        const request = await RequestModel.findOne({ requestId });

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

        // 2. Query all completed Reports
        const reports = await Report.find({ requestId }).sort({ createdAt: 1 });

        // 3. Merge workflow with reports
        const workflowWithReports = request.workflow.map((step: any) => {
            const report = reports.find((r) => r.analysisType === step.analysisType && (r.round || null) === (step.params?.round || null));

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
                error: request.error,
                timestamp: new Date().toISOString(),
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
            res.write(`data: ${JSON.stringify({ ...data, type: "update" })}\n\n`);

            if (data.status === "completed" || data.status === "failed") {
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

// export const getStatus = async (req: Request, res: Response) => {
//     const { requestId } = req.params;

//     try {
//         const request = await RequestModel.findOne({ requestId });

//         if (!request) {
//             return res.status(404).json({ error: "Request not found" });
//         }

//         const response: any = {
//             requestId: request.requestId,
//             status: request.status,
//             progress: request.progress,
//             workflow: request.workflow, // Return workflow in status check
//             createdAt: request.createdAt,
//             updatedAt: request.updatedAt,
//         };

//         // Include token usage if available
//         if (request.tokenUsage) {
//             response.tokenUsage = request.tokenUsage;
//         }

//         // If completed, include reports
//         if (request.status === "completed") {
//             const reports = await Report.find({ requestId }).sort({ createdAt: 1 });
//             response.reports = reports.map((report) => ({
//                 analysisType: report.analysisType,
//                 content: report.content,
//                 metadata: report.metadata,
//                 round: report.round,
//                 createdAt: report.createdAt,
//             }));
//         }

//         // If failed, include error
//         if (request.status === "failed") {
//             response.error = request.error;
//         }

//         res.json(response);
//     } catch (error) {
//         console.error(`❌ Failed to get status for ${requestId}:`, error);
//         res.status(500).json({ error: "Failed to get status" });
//     }
// };

export const analysisController = {
    analyzeRequest,
    getStatusStream,
    // getStatus,
};
