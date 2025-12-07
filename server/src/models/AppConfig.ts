import mongoose, { Schema, Document } from "mongoose";

export interface ILLMApiKeyConfig {
    _id?: mongoose.Types.ObjectId;
    key: string;

    // LLM Provider 配置
    provider: "google" | "deepseek" | "openai" | "anthropic";
    model: string;

    // LLM 參數
    llmConfig?: {
        temperature?: number;
        maxOutputTokens?: number;
    };

    // 適用角色
    roles: ("quick" | "deep")[];

    // 通用欄位
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number;
    notes?: string;
}

export interface IDataApiKeyConfig {
    _id?: mongoose.Types.ObjectId;
    key: string;
    provider: "alphaVantage" | "yahooFinance";

    // 通用欄位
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
        llm: mongoose.Types.DocumentArray<ILLMApiKeyConfig>;
        data: mongoose.Types.DocumentArray<IDataApiKeyConfig>;
    };

    // LLM Role Defaults
    llmRoleDefaults: {
        quick: {
            temperature: number;
            maxOutputTokens: number;
        };
        deep: {
            temperature: number;
            maxOutputTokens: number;
        };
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

const LLMApiKeyConfigSchema = new Schema({
    key: { type: String, required: true },
    provider: {
        type: String,
        required: true,
        enum: ["google", "deepseek", "openai", "anthropic"],
    },
    model: { type: String, required: true },
    llmConfig: {
        temperature: { type: Number },
        maxOutputTokens: { type: Number },
    },
    roles: [
        {
            type: String,
            enum: ["quick", "deep"],
            required: true,
        },
    ],
    isActive: { type: Boolean, default: true },
    usageCount: { type: Number, default: 0 },
    dailyLimit: { type: Number },
    lastUsedAt: { type: Date },
    lastResetAt: { type: Date },
    errorCount: { type: Number, default: 0 },
    notes: { type: String },
});

const DataApiKeyConfigSchema = new Schema({
    key: { type: String, required: true },
    provider: {
        type: String,
        required: true,
        enum: ["alphaVantage", "yahooFinance"],
    },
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
            llm: [LLMApiKeyConfigSchema],
            data: [DataApiKeyConfigSchema],
        },
        llmRoleDefaults: {
            quick: {
                temperature: { type: Number, default: 0.3 },
                maxOutputTokens: { type: Number, default: 8192 },
            },
            deep: {
                temperature: { type: Number, default: 0.7 },
                maxOutputTokens: { type: Number, default: 8192 },
            },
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
