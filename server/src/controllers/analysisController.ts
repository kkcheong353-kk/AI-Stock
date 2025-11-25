import { Request, Response } from "express";
import * as crypto from "crypto";
import { Request as RequestModel } from "../models/Request";
import { Report } from "../models/Report";
import { generateWorkflow, processAnalysis, statusEmitter } from "../services/workflow";
import { MarketType } from "../types/market";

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
        // Generate workflow
        const workflow = generateWorkflow(marketType);

        // Create request record in MongoDB with metadata and workflow
        await RequestModel.create({
            requestId,
            ticker,
            date,
            marketType,
            status: "pending",
            progress: 0,
            workflow,
        });

        // Start background processing
        processAnalysis(requestId, ticker, date, marketType);

        // Return request ID and workflow immediately
        res.json({
            requestId,
            status: "accepted",
            message: "Analysis started. Use GET /status/:requestId to check progress.",
            workflow,
        });
    } catch (error) {
        console.error(`❌ Failed to start analysis:`, error);
        res.status(500).json({ error: "Failed to start analysis" });
    }
};

export const getStatusStream = (req: Request, res: Response) => {
    const { requestId } = req.params;

    // SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    console.log(`🔌 [${requestId}] Client connected to SSE stream`);

    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: "connected", requestId, timestamp: new Date().toISOString() })}\n\n`);

    // Listener for status updates
    const listener = (data: any) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);

        // If completed or failed, close connection after a short delay to ensure message is received
        if (data.status === "completed" || data.status === "failed") {
            setTimeout(() => {
                res.end();
            }, 1000);
        }
    };

    // Register listener
    statusEmitter.on(`status:${requestId}`, listener);

    // Cleanup on close
    req.on("close", () => {
        console.log(`🔌 [${requestId}] Client disconnected from SSE stream`);
        statusEmitter.off(`status:${requestId}`, listener);
    });
};

export const getStatus = async (req: Request, res: Response) => {
    const { requestId } = req.params;

    try {
        const request = await RequestModel.findOne({ requestId });

        if (!request) {
            return res.status(404).json({ error: "Request not found" });
        }

        const response: any = {
            requestId: request.requestId,
            status: request.status,
            progress: request.progress,
            workflow: request.workflow, // Return workflow in status check
            createdAt: request.createdAt,
            updatedAt: request.updatedAt,
        };

        // Include token usage if available
        if (request.tokenUsage) {
            response.tokenUsage = request.tokenUsage;
        }

        // If completed, include reports
        if (request.status === "completed") {
            const reports = await Report.find({ requestId }).sort({ createdAt: 1 });
            response.reports = reports.map((report) => ({
                analysisType: report.analysisType,
                content: report.content,
                metadata: report.metadata,
                round: report.round,
                createdAt: report.createdAt,
            }));
        }

        // If failed, include error
        if (request.status === "failed") {
            response.error = request.error;
        }

        res.json(response);
    } catch (error) {
        console.error(`❌ Failed to get status for ${requestId}:`, error);
        res.status(500).json({ error: "Failed to get status" });
    }
};

export const analysisController = {
    analyzeRequest,
    getStatusStream,
    getStatus,
};