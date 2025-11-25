import mongoose from "mongoose";

export const ReportSchema = new mongoose.Schema(
    {
        requestId: { type: String, required: true },
        ticker: { type: String, required: true },
        date: { type: String, required: true },
        marketType: { type: String, required: true },
        analysisType: { type: String, required: true },
        content: { type: String, required: true },
        proposal: { type: String, enum: ["買入", "持有", "賣出", null], default: null },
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

export const Report = mongoose.model("Report", ReportSchema);