# 完整股票管理系統實施計畫

## 目標

建立一個企業級的股票管理系統,提供:

1. 統一的股票資料管理
2. 高效的搜尋和自動完成功能
3. 智能快取機制
4. 管理介面
5. 資料同步機制

---

## Stock 資料模型設計

### 核心設計理念

基於現有系統的架構模式 (參考 [`AnalysisRequest`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/models/AnalysisRequest.ts) 和 [`User`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/models/User.ts)),設計一個完整的 Stock 模型。

### 資料模型結構

```typescript
// server/src/models/Stock.ts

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
            enum: Object.values(MarketType),
            index: true,
        },

        // 市場數據
        exchange: { type: String, required: true },
        currency: { type: String, required: true, default: "USD" },
        type: {
            type: String,
            required: true,
            enum: ["stock", "etf", "index", "fund", "other"],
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
            enum: ["yfinance", "alpha_vantage", "aastocks", "manual"],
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

// 4. 全文搜尋索引 (name + nameZh)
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

export const Stock = mongoose.model<IStock>("Stock", StockSchema);
```

---

## 設計亮點說明

### 1. 多語言支援

-   `name`: 主要名稱 (根據市場自動選擇)
-   `nameEn`: 英文名稱
-   `nameZh`: 中文名稱
-   支援中英文混合搜尋

### 2. 搜尋優化

-   **`searchTerms`**: 預處理的搜尋關鍵字
    -   例如: `["tengxun", "tx", "tencent"]` (拼音、簡稱)
-   **`aliases`**: 常用別名
    -   例如: `["0700", "00700", "TCEHY"]`
-   **全文索引**: MongoDB text index 支援模糊搜尋
-   **熱門排序**: 根據 `searchCount` 優先顯示常用股票

### 3. 資料同步機制

-   `dataSource`: 記錄資料來源
-   `lastSyncedAt`: 追蹤同步時間
-   `syncStatus`: 同步狀態管理
-   支援定期自動同步和手動觸發

### 4. 使用統計

-   `searchCount`: 搜尋熱度
-   `analysisCount`: 分析頻率
-   用於優化搜尋排序和快取策略

### 5. 軟刪除支援

-   `isActive`: 啟用/停用
-   `isDelisted`: 下市標記
-   保留歷史數據,不直接刪除

---

## 與現有系統的整合

### 1. AnalysisRequest 整合

```typescript
// 在 AnalysisRequest 中新增關聯
export const AnalysisRequestSchema = new mongoose.Schema({
    // ... 現有欄位
    stockId: { type: Schema.Types.ObjectId, ref: "Stock" }, // 新增
    // ...
});

// 在創建分析時自動更新股票統計
async function createAnalysisRequest(ticker: string, market: MarketType) {
    const stock = await Stock.findOne({ symbol: ticker, market });
    if (stock) {
        await stock.incrementAnalysisCount();
    }
    // ... 創建分析請求
}
```

### 2. 搜尋 API 整合

```typescript
// 現有的 searchStocks 服務將改為優先使用本地資料庫
export const searchStocks = async (query: string, market?: MarketContext): Promise<StockSearchResult[]> => {
    try {
        // 1. 先從本地資料庫搜尋
        const localResults = await Stock.search(query, market?.marketType);

        if (localResults.length > 0) {
            return localResults.map(formatStockResult);
        }

        // 2. 如果本地沒有,則從外部 API 搜尋
        const externalResults = await routeToVendor("search_stocks", query, market);

        // 3. 將外部結果存入資料庫 (背景任務)
        saveStocksToDatabase(externalResults);

        return externalResults;
    } catch (error) {
        console.error("搜尋錯誤:", error);
        return [];
    }
};
```

---

## 提議的修改

### 新增檔案

#### 後端

1. **[NEW]** [`server/src/models/Stock.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/models/Stock.ts)

    - Stock 資料模型定義

2. **[NEW]** [`server/src/services/stockManagement.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/stockManagement.ts)

    - 股票管理服務 (CRUD, 搜尋, 同步)

3. **[NEW]** [`server/src/services/stockSync.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/stockSync.ts)

    - 資料同步服務 (定期同步、批量導入)

4. **[NEW]** [`server/src/controllers/stockController.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/controllers/stockController.ts)

    - 股票管理 API 控制器

5. **[NEW]** [`server/src/routes/stockManagement.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/routes/stockManagement.ts)
    - 股票管理路由 (Admin only)

#### 前端

6. **[NEW]** [`client/src/composables/useStockSearch.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/composables/useStockSearch.ts)

    - 統一的股票搜尋 composable

7. **[NEW]** [`client/src/composables/useStockManagement.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/composables/useStockManagement.ts)

    - 股票管理 composable (Admin)

8. **[NEW]** [`client/src/views/StockManagementPage.vue`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/views/StockManagementPage.vue)
    - 股票管理頁面 (Admin)

### 修改檔案

#### 後端

1. **[MODIFY]** [`server/src/services/stockSearch.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/stockSearch.ts)

    - 整合本地資料庫搜尋
    - 實現混合搜尋策略 (本地優先 + 外部備援)

2. **[MODIFY]** [`server/src/models/AnalysisRequest.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/models/AnalysisRequest.ts)

    - 新增 `stockId` 欄位關聯 Stock 模型

3. **[MODIFY]** [`server/src/routes/index.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/routes/index.ts)
    - 註冊股票管理路由

#### 前端

4. **[MODIFY]** [`client/src/components/ui/StockSearchInput.vue`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/components/ui/StockSearchInput.vue)

    - 使用 `useStockSearch` composable
    - 新增最近搜尋記錄顯示
    - 新增熱門股票推薦

5. **[MODIFY]** [`client/src/components/analysis/AnalysisForm.vue`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/components/analysis/AnalysisForm.vue)

    - 替換 InputText 為 StockSearchInput

6. **[MODIFY]** [`client/src/router/index.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/router/index.ts)
    - 新增股票管理頁面路由

---

## 驗證計畫

### 自動化測試

#### 1. 後端單元測試

**測試檔案**: `server/src/models/__tests__/Stock.test.ts` (新建)

```typescript
describe("Stock Model", () => {
    test("應該能創建股票記錄", async () => {
        const stock = await Stock.create({
            symbol: "AAPL",
            name: "Apple Inc.",
            market: MarketType.US,
            exchange: "NASDAQ",
            currency: "USD",
            type: "stock",
        });
        expect(stock.symbol).toBe("AAPL");
    });

    test("應該能搜尋股票", async () => {
        const results = await Stock.search("Apple", MarketType.US);
        expect(results.length).toBeGreaterThan(0);
    });

    test("應該能增加搜尋計數", async () => {
        const stock = await Stock.findOne({ symbol: "AAPL" });
        const oldCount = stock.searchCount;
        await stock.incrementSearchCount();
        expect(stock.searchCount).toBe(oldCount + 1);
    });
});
```

**執行命令**: `npm test -- Stock.test.ts`

#### 2. API 整合測試

**測試檔案**: `server/src/routes/__tests__/stockManagement.test.ts` (新建)

```typescript
describe("Stock Management API", () => {
    test("GET /api/stocks 應該返回搜尋結果", async () => {
        const res = await request(app).get("/api/stocks?q=AAPL").expect(200);
        expect(res.body).toBeInstanceOf(Array);
    });

    test("POST /api/stock-management 應該創建股票 (Admin)", async () => {
        const res = await request(app).post("/api/stock-management").set("Authorization", `Bearer ${adminToken}`).send({ symbol: "TSLA", name: "Tesla", market: "US" }).expect(201);
    });
});
```

**執行命令**: `npm test -- stockManagement.test.ts`

### 手動測試

#### 1. 搜尋功能測試

**步驟**:

1. 啟動開發伺服器: `npm run dev` (前端和後端)
2. 開啟瀏覽器訪問 `http://localhost:5173`
3. 登入系統
4. 在分析頁面的股票代碼輸入框輸入 "APP"
5. **預期結果**: 應該顯示下拉選單,包含 AAPL 等相關股票
6. 選擇一個股票
7. **預期結果**: 輸入框應該自動填入選擇的股票代碼

#### 2. 管理介面測試 (Admin)

**步驟**:

1. 使用管理員帳號登入
2. 訪問 `/stock-management` 頁面
3. 測試新增股票功能
4. 測試編輯股票資訊
5. 測試批量導入功能
6. 測試資料同步功能

#### 3. 效能測試

**步驟**:

1. 在資料庫中插入 10,000 筆股票資料
2. 測試搜尋響應時間 (應 < 200ms)
3. 測試自動完成延遲 (應 < 300ms)
4. 檢查資料庫索引是否正確使用

---

## 實施階段

### Phase 1: 基礎建設 (2-3 天)

-   [ ] 建立 Stock Model
-   [ ] 實現基本 CRUD 服務
-   [ ] 建立搜尋 API
-   [ ] 撰寫單元測試

### Phase 2: 前端整合 (1-2 天)

-   [ ] 創建 useStockSearch composable
-   [ ] 更新 StockSearchInput 組件
-   [ ] 整合到 AnalysisForm
-   [ ] 測試用戶體驗

### Phase 3: 管理功能 (2-3 天)

-   [ ] 建立管理介面
-   [ ] 實現批量導入
-   [ ] 實現資料同步
-   [ ] Admin 權限控制

### Phase 4: 優化與測試 (1-2 天)

-   [ ] 效能優化
-   [ ] 快取策略
-   [ ] 完整測試
-   [ ] 文件撰寫

---

## 風險與注意事項

### 技術風險

1. **資料量問題**

    - 全球股票數量龐大 (10 萬+ 檔)
    - **解決方案**: 分批導入、按需同步

2. **搜尋效能**

    - 大量資料可能影響搜尋速度
    - **解決方案**: 適當的索引、快取熱門結果

3. **資料一致性**
    - 外部 API 資料可能變化
    - **解決方案**: 定期同步、版本控制

### 業務風險

1. **資料準確性**

    - 需要確保股票資訊正確
    - **解決方案**: 多來源驗證、人工審核

2. **維護成本**
    - 需要定期更新資料
    - **解決方案**: 自動化同步、異常監控

---

## 後續擴展

1. **智能推薦**

    - 基於用戶搜尋歷史推薦
    - 相關股票推薦

2. **多語言搜尋**

    - 拼音搜尋 (中文股票)
    - 模糊匹配優化

3. **即時數據**

    - 整合即時股價
    - WebSocket 推送

4. **分析整合**
    - 股票關聯分析
    - 產業分析

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
