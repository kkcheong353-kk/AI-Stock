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
        preMarketStart?: string; // '04:00' (可選)
        postMarketEnd?: string; // '20:00' (可選)
    };
    currency: string; // 'USD', 'HKD', 'CNY'
    exchanges: string[]; // ['NASDAQ', 'NYSE']

    // 市場特性
    is24x7: boolean; // 是否 24/7 交易 (加密貨幣、商品)
    category: "stock" | "commodity" | "crypto"; // 市場類別

    // 股票代碼配置
    symbolConfig: {
        suffix: string; // '.HK', '.SS', '' for US
        validationPattern: string; // 正則表達式字串 (e.g., "^[A-Z]{1,5}$")
        validationMessage: string; // 驗證失敗訊息
        example: string; // 範例代碼 (e.g., "AAPL", "00700")
    };

    // UI 配置
    uiConfig?: {
        severity: string; // PrimeVue severity: 'success', 'warning', 'info', etc.
        color?: string; // 自訂顏色
    };

    // 元數據
    icon?: string; // 國旗或圖示 URL
    description?: string; // 市場描述
}

// 市場設定文檔介面
export interface IMarketSettings extends Document {
    markets: IMarketConfig[];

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
        preMarketStart: { type: String },
        postMarketEnd: { type: String },
    },
    currency: { type: String, required: true, uppercase: true },
    exchanges: [{ type: String, required: true }],
    is24x7: { type: Boolean, default: false },
    category: { type: String, enum: ["stock", "commodity", "crypto"], default: "stock" },
    symbolConfig: {
        suffix: { type: String, default: "" },
        validationPattern: { type: String, required: true },
        validationMessage: { type: String, required: true },
        example: { type: String, required: true },
    },
    uiConfig: {
        severity: { type: String, default: "secondary" },
        color: { type: String },
    },
    icon: { type: String },
    description: { type: String },
});

const MarketSettingsSchema = new Schema(
    {
        markets: [MarketConfigSchema],
        version: { type: Number, default: 1 },
        updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    },
    {
        timestamps: true,
    }
);

// Instance Methods
MarketSettingsSchema.methods.getEnabledMarkets = function (): IMarketConfig[] {
    return this.markets.filter((m: IMarketConfig) => m.enabled);
};

MarketSettingsSchema.methods.getMarketByCode = function (code: string): IMarketConfig | null {
    return this.markets.find((m: IMarketConfig) => m.code === code.toUpperCase()) || null;
};

export const MarketSettings = mongoose.model<IMarketSettings>("MarketSettings", MarketSettingsSchema);
