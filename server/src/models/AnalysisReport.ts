import mongoose from "mongoose";
import { MarketType, ProposalType, MarketPhase } from "@/types";

export const AnalysisReportSchema = new mongoose.Schema(
    {
        // requestId: { type: String, required: true }, // Removed requestId linkage
        ticker: { type: String, required: true },

        tradingDate: { type: Date, required: true }, // Standardized Date (UTC 00:00:00)
        tradingDateStr: { type: String, required: true }, // Standardized YYYY-MM-DD
        marketDate: { type: Date, required: true }, // Local market time (Date object)
        marketDateStr: { type: String, required: true }, // Local market time YYYY-MM-DD HH:mm:ss
        marketType: { type: String, required: true, enum: Object.values(MarketType) },
        marketPhase: { type: String, enum: [...Object.values(MarketPhase), null], default: null },
        phaseTimestamp: { type: String, default: null }, // e.g., "09:45"
        analysisType: { type: String, required: true },
        content: { type: String, required: false, default: "" }, // 允許 Early Save 時為空字串
        proposal: { type: String, enum: [...Object.values(ProposalType), null], default: null },
        riskLevel: { type: Number, min: 0, max: 100, default: null },
        metadata: {
            duration: { type: Number, required: true },
            tokenUsage: {
                inputTokens: { type: Number, required: true },
                outputTokens: { type: Number, required: true },
                totalTokens: { type: Number, required: true },
            },
            finishReason: { type: String, required: true },
            avgLogprobs: { type: mongoose.Schema.Types.Mixed, required: true },
        },
        rawData: { type: mongoose.Schema.Types.Mixed, default: {} },
        round: { type: Number, default: null },
    },
    { timestamps: true }
);

// 複合索引，加速查詢
AnalysisReportSchema.index({ ticker: 1, tradingDate: 1, analysisType: 1, round: 1 });
// AnalysisReportSchema.index({ requestId: 1 }); // Removed requestId index
AnalysisReportSchema.index({ marketPhase: 1 }); // Useful for querying by phase
AnalysisReportSchema.index({ marketType: 1 }); // Useful for querying by market type
AnalysisReportSchema.index({ proposal: 1 }); // Useful for querying by proposal type
AnalysisReportSchema.index({ riskLevel: 1 }); // Useful for querying by risk level

export const AnalysisReport = mongoose.model("AnalysisReport", AnalysisReportSchema);
