import mongoose from "mongoose";
import { MarketType } from "@/types";

export const RequestSchema = new mongoose.Schema(
    {
        requestId: { type: String, required: true, unique: true },
        ticker: { type: String, required: true, index: true },

        tradingDate: { type: Date, required: true }, // Standardized Date (UTC 00:00:00)
        tradingDateStr: { type: String, required: true }, // Standardized YYYY-MM-DD
        marketDate: { type: Date, required: true }, // Local market time (Date object)
        marketDateStr: { type: String, required: true }, // Local market time YYYY-MM-DD HH:mm:ss
        marketType: { type: String, required: true, enum: Object.values(MarketType) },
        status: { type: String, required: true, default: "pending" },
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
    },
    { timestamps: true }
);

export const Request = mongoose.model("Request", RequestSchema);
