import mongoose from "mongoose";

export const RequestSchema = new mongoose.Schema(
    {
        requestId: { type: String, required: true, unique: true },
        ticker: { type: String, required: true, index: true },
        date: { type: String, required: true },
        marketType: { type: String, required: true },
        status: { type: String, required: true, default: "pending" },
        progress: { type: Number, default: 0 },
        workflow: [
            {
                id: String,
                label: String,
                status: String,
                description: String,
                updatedAt: Date,
                report: mongoose.Schema.Types.Mixed,
            },
        ],
        error: { type: String },
        tokenUsage: {
            inputTokens: { type: Number, default: 0 },
            outputTokens: { type: Number, default: 0 },
            totalTokens: { type: Number, default: 0 },
        },
    },
    { timestamps: true }
);

export const Request = mongoose.model("Request", RequestSchema);