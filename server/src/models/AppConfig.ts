import mongoose, { Schema, Document } from "mongoose";

export interface IApiKeyConfig {
    _id?: mongoose.Types.ObjectId; // MongoDB ID
    key: string;
    provider: string; // 'google', 'alpha_vantage'
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number;
    notes?: string;
}

export interface IAppConfig extends Document {
    // API Keys
    apiKeys: {
        google: mongoose.Types.DocumentArray<IApiKeyConfig>;
        alphaVantage: mongoose.Types.DocumentArray<IApiKeyConfig>;
    };

    // Virtual Modes
    virtualModes: {
        market: boolean;
        news: boolean;
        fundamentals: boolean;
        bull: boolean;
        bear: boolean;
        researchManager: boolean;
        trader: boolean;
        risky: boolean;
        safe: boolean;
        neutral: boolean;
        riskJudge: boolean;
    };

    // Analysis Parameters
    analysisParams: {
        maxDebateRounds: number;
        maxRiskDebateRounds: number;
        marketDataLookbackMonths: number;
        companyNewsLookbackDays: number;
        globalNewsLookbackDays: number;
        googleNewsMaxPages: number;
    };

    // Data Formats
    dataFormats: {
        stock: "json" | "csv";
        indicator: "json" | "csv";
        news: "json" | "csv";
        fundamentals: "json" | "csv";
    };

    // Cache Settings
    cacheSettings: {
        usePhaseSeparation: boolean;
        apiCacheExpiryMs: number;
    };

    // Server Settings
    serverSettings: {
        alphaApiBaseUrl: string;
    };

    // Metadata
    version: number;
    createdAt: Date;
    updatedAt: Date;
}

const ApiKeyConfigSchema = new Schema({
    key: { type: String, required: true },
    provider: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    usageCount: { type: Number, default: 0 },
    dailyLimit: { type: Number },
    lastUsedAt: { type: Date },
    lastResetAt: { type: Date },
    errorCount: { type: Number, default: 0 },
    notes: { type: String },
});

const AppConfigSchema = new Schema(
    {
        apiKeys: {
            google: [ApiKeyConfigSchema],
            alphaVantage: [ApiKeyConfigSchema],
        },
        virtualModes: {
            market: { type: Boolean, default: true },
            news: { type: Boolean, default: true },
            fundamentals: { type: Boolean, default: true },
            bull: { type: Boolean, default: true },
            bear: { type: Boolean, default: true },
            researchManager: { type: Boolean, default: true },
            trader: { type: Boolean, default: true },
            risky: { type: Boolean, default: true },
            safe: { type: Boolean, default: true },
            neutral: { type: Boolean, default: true },
            riskJudge: { type: Boolean, default: true },
        },
        analysisParams: {
            maxDebateRounds: { type: Number, default: 1, min: 1, max: 10 },
            maxRiskDebateRounds: { type: Number, default: 1, min: 1, max: 10 },
            marketDataLookbackMonths: { type: Number, default: 3, min: 1, max: 24 },
            companyNewsLookbackDays: { type: Number, default: 7, min: 1, max: 30 },
            globalNewsLookbackDays: { type: Number, default: 7, min: 1, max: 30 },
            googleNewsMaxPages: { type: Number, default: 5, min: 1, max: 10 },
        },
        dataFormats: {
            stock: { type: String, enum: ["json", "csv"], default: "csv" },
            indicator: { type: String, enum: ["json", "csv"], default: "csv" },
            news: { type: String, enum: ["json", "csv"], default: "json" },
            fundamentals: { type: String, enum: ["json", "csv"], default: "json" },
        },
        cacheSettings: {
            usePhaseSeparation: { type: Boolean, default: false },
            apiCacheExpiryMs: { type: Number, default: 300000 },
        },
        serverSettings: {
            alphaApiBaseUrl: { type: String, default: "https://www.alphavantage.co/query" },
        },
        version: { type: Number, default: 1 },
    },
    {
        timestamps: true,
    }
);

// Ensure only one document exists (singleton pattern via logic, but schema allows multiple if needed for history)
// We will enforce singleton in the service layer.

export const AppConfig = mongoose.model<IAppConfig>("AppConfig", AppConfigSchema);
