import mongoose from "mongoose";
import { MarketType, MarketPhase } from "@/types";

export const AnalysisRequestSchema = new mongoose.Schema(
    {
        requestId: { type: String, required: true, unique: true },
        ticker: { type: String, required: true, index: true },

        tradingDate: { type: Date, required: true }, // Standardized Date (UTC 00:00:00)
        tradingDateStr: { type: String, required: true }, // Standardized YYYY-MM-DD
        marketDate: { type: Date, required: true, index: true }, // Local market time (Date object)
        marketDateStr: { type: String, required: true }, // Local market time YYYY-MM-DD HH:mm:ss
        marketType: { type: String, required: true, enum: Object.values(MarketType), index: true },
        marketPhase: { type: String, required: true, enum: Object.values(MarketPhase), index: true },
        status: { type: String, required: true, default: "pending", index: true },
        progress: { type: Number, default: 0 },
        workflow: [
            {
                id: String,
                label: String,
                status: String,
                description: String,
                analysisType: String, // For matching with Report Collection
                params: {
                    // Step parameters (e.g., round number for debates)
                    llmModel: String, // "quick" or "deep" - determines which LLM to use
                    round: Number,
                },
                updatedAt: Date,
                proposal: { type: String, enum: ["買入", "持有", "賣出"], default: null },
                riskLevel: { type: Number, default: null },
                reportId: { type: String, default: null }, // Link to AnalysisReport
            },
        ],
        error: { type: String },
        tokenUsage: {
            inputTokens: { type: Number, default: 0 },
            outputTokens: { type: Number, default: 0 },
            totalTokens: { type: Number, default: 0 },
        },
        duration: { type: Number, default: null }, // 執行時間（毫秒）
        startTime: { type: Date, default: null }, // 開始處理時間
        proposal: { type: String, enum: ["買入", "持有", "賣出"], default: null },
        riskLevel: { type: Number, default: null },
        isDeleted: { type: Boolean, default: false, index: true }, // Soft delete flag
        deletedAt: { type: Date, default: null }, // Soft delete timestamp
    },
    { timestamps: true }
);

// Add compound index for ticker, trading date, and market type queries
AnalysisRequestSchema.index({ ticker: 1, tradingDate: 1, marketType: 1 });
AnalysisRequestSchema.index({ isDeleted: 1 });

export const AnalysisRequest = mongoose.model("AnalysisRequest", AnalysisRequestSchema);
