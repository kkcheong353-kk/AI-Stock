import mongoose, { Schema, Document } from "mongoose";

// 市場設定介面
export interface IMarketConfig {
    code: string; // 'US', 'HK', 'CN', etc.
    name: string; // '美股', '港股', '陸股'
    nameEn: string; // 'US Stock', 'Hong Kong Stock'
    enabled: boolean; // 是否啟用
    priority: number; // 顯示優先順序 (1 = 最高)
    aliases: string[]; // 別名 ['SHH', 'SZSE'] for CN

    // 市場特定參數
    tradingHours: {
        open: string; // '09:30'
        close: string; // '16:00'
        timezone: string; // 'America/New_York'
    };
    currency: string; // 'USD', 'HKD', 'CNY'
    exchanges: string[]; // ['NASDAQ', 'NYSE']

    // 元數據
    icon?: string; // 國旗或圖示 URL
    description?: string; // 市場描述
}

// API 設定介面
export interface IAPIConfig {
    alphaVantage: {
        apiKey: string;
        enabled: boolean;
        rateLimit: number; // requests per minute
    };
    yahooFinance: {
        enabled: boolean;
        timeout: number; // ms
    };
    deepSeek: {
        apiKey: string;
        model: string;
        enabled: boolean;
    };
}

// 系統設定文檔介面
export interface ISystemSettings extends Document {
    markets: IMarketConfig[];
    api: IAPIConfig;

    // 元數據
    version: number; // 設定版本號
    updatedAt: Date;
    updatedBy?: Schema.Types.ObjectId;

    // Methods
    getEnabledMarkets(): IMarketConfig[];
    getMarketByCode(code: string): IMarketConfig | null;
}

const MarketConfigSchema = new Schema({
    code: { type: String, required: true, uppercase: true },
    name: { type: String, required: true },
    nameEn: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    priority: { type: Number, required: true },
    aliases: [{ type: String, uppercase: true }],
    tradingHours: {
        open: { type: String, required: true },
        close: { type: String, required: true },
        timezone: { type: String, required: true },
    },
    currency: { type: String, required: true, uppercase: true },
    exchanges: [{ type: String, required: true }],
    icon: { type: String },
    description: { type: String },
});

const SystemSettingsSchema = new Schema(
    {
        markets: [MarketConfigSchema],
        api: {
            alphaVantage: {
                apiKey: { type: String, default: "" },
                enabled: { type: Boolean, default: false },
                rateLimit: { type: Number, default: 5 },
            },
            yahooFinance: {
                enabled: { type: Boolean, default: true },
                timeout: { type: Number, default: 5000 },
            },
            deepSeek: {
                apiKey: { type: String, default: "" },
                model: { type: String, default: "deepseek-chat" },
                enabled: { type: Boolean, default: false },
            },
        },
        version: { type: Number, default: 1 },
        updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },
    {
        timestamps: true,
    }
);

// Instance Methods
SystemSettingsSchema.methods.getEnabledMarkets = function (): IMarketConfig[] {
    return this.markets.filter((m: IMarketConfig) => m.enabled);
};

SystemSettingsSchema.methods.getMarketByCode = function (code: string): IMarketConfig | null {
    return this.markets.find((m: IMarketConfig) => m.code === code.toUpperCase()) || null;
};

export const SystemSettings = mongoose.model<ISystemSettings>("SystemSettings", SystemSettingsSchema);
