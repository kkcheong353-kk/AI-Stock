import mongoose, { Schema, Document } from "mongoose";
import { MarketType } from "@/types";

export interface IStock extends Document {
    // ===== 基本資訊 =====
    symbol: string; // 股票代碼 (標準化格式,如 AAPL, 00700.HK)
    name: string; // 公司名稱
    nameEn?: string; // 英文名稱
    nameZh?: string; // 中文名稱
    market: MarketType; // 市場類型 (US, HK, CN)

    // ===== 市場數據 =====
    exchange: string; // 交易所 (NASDAQ, NYSE, HKEX, SSE, SZSE)
    currency: string; // 交易貨幣 (USD, HKD, CNY)
    type: string; // 證券類型 (stock, etf, index, fund)

    // ===== 元數據 =====
    metadata?: {
        sector?: string; // 產業類別
        industry?: string; // 行業
        country?: string; // 國家
        marketCap?: number; // 市值
        isin?: string; // 國際證券識別碼
        cusip?: string; // 美國證券識別碼
        description?: string; // 公司簡介
        website?: string; // 公司網站
        logo?: string; // Logo URL
    };

    // ===== 搜尋優化 =====
    searchTerms: string[]; // 搜尋關鍵字 (包含拼音、簡稱等)
    aliases: string[]; // 別名 (如 騰訊 = 0700, Tencent)

    // ===== 狀態管理 =====
    isActive: boolean; // 是否啟用 (停牌、下市的股票設為 false)
    isDelisted: boolean; // 是否已下市
    delistedDate?: Date; // 下市日期

    // ===== 資料來源 =====
    dataSource: string; // 資料來源 (yfinance, alpha_vantage, manual)
    lastSyncedAt?: Date; // 最後同步時間
    syncStatus?: "success" | "failed" | "pending";
    syncError?: string; // 同步錯誤訊息

    // ===== 使用統計 =====
    searchCount: number; // 被搜尋次數
    analysisCount: number; // 被分析次數
    lastSearchedAt?: Date; // 最後被搜尋時間
    lastAnalyzedAt?: Date; // 最後被分析時間

    // ===== 管理資訊 =====
    createdBy?: Schema.Types.ObjectId; // 創建者 (ref: User)
    updatedBy?: Schema.Types.ObjectId; // 更新者 (ref: User)
    notes?: string; // 管理備註

    // ===== 時間戳記 =====
    createdAt: Date;
    updatedAt: Date;

    // ===== Methods =====
    incrementSearchCount(): Promise<void>;
    incrementAnalysisCount(): Promise<void>;
    markAsDelisted(date?: Date): Promise<void>;
}

// Static methods interface
export interface IStockModel extends mongoose.Model<IStock> {
    search(query: string, market?: MarketType, limit?: number): Promise<IStock[]>;
    getPopular(market?: MarketType, limit?: number): Promise<IStock[]>;
    updateSyncStatus(symbols: string[], status: "success" | "failed", error?: string): Promise<any>;
}

const StockSchema: Schema = new Schema(
    {
        // 基本資訊
        symbol: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
            index: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
            index: "text", // 全文搜尋索引
        },
        nameEn: { type: String, trim: true },
        nameZh: { type: String, trim: true, index: "text" },
        market: {
            type: String,
            required: true,
            uppercase: true, // Enforce uppercase
            // enum: Object.values(MarketType), // Relaxed enum for now as we have many markets like SHH, TW, JP
            index: true,
        },

        // 市場數據
        exchange: { type: String, required: true },
        currency: { type: String, required: true, default: "USD" },
        type: {
            type: String,
            required: true,
            lowercase: true, // Enforce lowercase
            enum: ["stock", "equity", "etf", "index", "fund", "future", "other"], // Expanded enum
            default: "stock",
            index: true,
        },

        // 元數據
        metadata: {
            sector: { type: String },
            industry: { type: String },
            country: { type: String },
            marketCap: { type: Number },
            isin: { type: String },
            cusip: { type: String },
            description: { type: String },
            website: { type: String },
            logo: { type: String },
        },

        // 搜尋優化
        searchTerms: [{ type: String, lowercase: true }],
        aliases: [{ type: String, uppercase: true }],

        // 狀態管理
        isActive: { type: Boolean, default: true, index: true },
        isDelisted: { type: Boolean, default: false },
        delistedDate: { type: Date },

        // 資料來源
        dataSource: {
            type: String,
            required: true,
            enum: ["yfinance", "alpha_vantage", "aastocks", "manual", "api"],
            default: "manual",
        },
        lastSyncedAt: { type: Date },
        syncStatus: {
            type: String,
            enum: ["success", "failed", "pending"],
        },
        syncError: { type: String },

        // 使用統計
        searchCount: { type: Number, default: 0 },
        analysisCount: { type: Number, default: 0 },
        lastSearchedAt: { type: Date },
        lastAnalyzedAt: { type: Date },

        // 管理資訊
        createdBy: { type: Schema.Types.ObjectId, ref: "User" },
        updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
        notes: { type: String },
    },
    {
        timestamps: true,
    }
);

// ===== 複合索引 =====
// 1. 市場 + 代碼 (唯一性約束)
StockSchema.index({ market: 1, symbol: 1 }, { unique: true });

// 2. 搜尋優化 (市場 + 啟用狀態 + 搜尋次數)
StockSchema.index({ market: 1, isActive: 1, searchCount: -1 });

// 3. 同步狀態查詢
StockSchema.index({ syncStatus: 1, lastSyncedAt: 1 });

// 4. 全文搜尋索引 (name + nameZh) - Note: name is already indexed as text above, but combining fields is good
StockSchema.index({ name: "text", nameZh: "text" });

// ===== Instance Methods =====

// 增加搜尋計數
StockSchema.methods.incrementSearchCount = async function () {
    this.searchCount += 1;
    this.lastSearchedAt = new Date();
    await this.save();
};

// 增加分析計數
StockSchema.methods.incrementAnalysisCount = async function () {
    this.analysisCount += 1;
    this.lastAnalyzedAt = new Date();
    await this.save();
};

// 標記為已下市
StockSchema.methods.markAsDelisted = async function (date?: Date) {
    this.isDelisted = true;
    this.isActive = false;
    this.delistedDate = date || new Date();
    await this.save();
};

// ===== Static Methods =====

// 搜尋股票 (智能搜尋)
StockSchema.statics.search = async function (query: string, market?: MarketType, limit: number = 20) {
    const searchRegex = new RegExp(query, "i");
    const filter: any = { isActive: true };

    if (market) {
        filter.market = market;
    }

    // 多欄位搜尋
    filter.$or = [{ symbol: searchRegex }, { name: searchRegex }, { nameEn: searchRegex }, { nameZh: searchRegex }, { aliases: searchRegex }, { searchTerms: searchRegex }];

    return this.find(filter)
        .sort({ searchCount: -1, symbol: 1 }) // 優先顯示熱門股票
        .limit(limit)
        .select("symbol name nameEn nameZh market exchange type currency metadata.sector");
};

// 按市場獲取熱門股票
StockSchema.statics.getPopular = async function (market?: MarketType, limit: number = 10) {
    const filter: any = { isActive: true };
    if (market) filter.market = market;

    return this.find(filter).sort({ searchCount: -1 }).limit(limit).select("symbol name market searchCount");
};

// 批量更新同步狀態
StockSchema.statics.updateSyncStatus = async function (symbols: string[], status: "success" | "failed", error?: string) {
    return this.updateMany(
        { symbol: { $in: symbols } },
        {
            syncStatus: status,
            lastSyncedAt: new Date(),
            ...(error && { syncError: error }),
        }
    );
};

export const Stock = mongoose.model<IStock, IStockModel>("Stock", StockSchema);
