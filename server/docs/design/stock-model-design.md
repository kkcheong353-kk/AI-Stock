# Stock 資料模型深入討論

## 設計理念

Stock 資料模型是整個股票管理系統的核心,設計時考慮了以下幾個關鍵面向:

### 1. 多層次資料結構

```mermaid
graph TD
    A[Stock Model] --> B[基本資訊層]
    A --> C[市場數據層]
    A --> D[元數據層]
    A --> E[搜尋優化層]
    A --> F[狀態管理層]
    A --> G[資料來源層]
    A --> H[使用統計層]
    A --> I[管理資訊層]

    B --> B1[symbol, name, market]
    C --> C1[exchange, currency, type]
    D --> D1[sector, industry, marketCap]
    E --> E1[searchTerms, aliases]
    F --> F1[isActive, isDelisted]
    G --> G1[dataSource, syncStatus]
    H --> H1[searchCount, analysisCount]
    I --> I1[createdBy, notes]
```

### 2. 設計原則

#### 原則一:可擴展性

-   使用 `metadata` 物件存儲可選的擴展資訊
-   未來可以輕鬆新增欄位而不影響現有結構

#### 原則二:效能優化

-   多個索引支援不同的查詢場景
-   `searchTerms` 預處理減少即時計算
-   `searchCount` 支援熱門排序

#### 原則三:資料完整性

-   複合唯一索引 `(market, symbol)` 防止重複
-   必填欄位確保基本資訊完整
-   枚舉類型限制資料範圍

#### 原則四:可追溯性

-   記錄資料來源 (`dataSource`)
-   記錄同步狀態 (`syncStatus`, `lastSyncedAt`)
-   記錄使用情況 (`searchCount`, `lastSearchedAt`)

---

## 核心欄位詳解

### 基本資訊層

```typescript
{
    symbol: string;        // 股票代碼
    name: string;          // 主要名稱
    nameEn?: string;       // 英文名稱
    nameZh?: string;       // 中文名稱
    market: MarketType;    // 市場類型
}
```

**設計考量**:

1. **`symbol` 標準化**

    - 美股: `AAPL`, `TSLA`
    - 港股: `00700.HK`, `09988.HK`
    - 陸股: `600519.SS`, `000001.SZ`
    - 統一使用大寫,包含交易所後綴

2. **多語言名稱**

    - `name`: 根據市場自動選擇主要名稱
    - `nameEn`: 英文名稱 (如 "Apple Inc.")
    - `nameZh`: 中文名稱 (如 "蘋果公司")
    - 支援中英文混合搜尋

3. **市場類型**
    - 使用現有的 `MarketType` 枚舉
    - 確保與 `AnalysisRequest` 一致

### 市場數據層

```typescript
{
    exchange: string; // 交易所
    currency: string; // 貨幣
    type: string; // 證券類型
}
```

**實際範例**:

| 股票     | exchange | currency | type  |
| -------- | -------- | -------- | ----- |
| AAPL     | NASDAQ   | USD      | stock |
| 00700.HK | HKEX     | HKD      | stock |
| SPY      | NYSE     | USD      | etf   |
| ^GSPC    | INDEX    | USD      | index |

### 搜尋優化層

```typescript
{
    searchTerms: string[];  // 搜尋關鍵字
    aliases: string[];      // 別名
}
```

**為什麼需要這些欄位?**

#### `searchTerms` - 預處理搜尋關鍵字

**問題**: 用戶可能用不同方式搜尋同一支股票

-   騰訊控股: "tengxun", "tencent", "tx", "騰訊"
-   台積電: "taiji", "tsmc", "2330"

**解決方案**: 預先生成所有可能的搜尋詞

```typescript
// 騰訊控股 (00700.HK)
{
    symbol: "00700.HK",
    name: "騰訊控股",
    nameEn: "Tencent Holdings",
    searchTerms: [
        "tengxun",      // 拼音
        "tencent",      // 英文
        "tx",           // 簡稱
        "腾讯",         // 簡體
        "騰訊"          // 繁體
    ],
    aliases: ["0700", "00700", "TCEHY"]  // 不同市場的代碼
}
```

**搜尋範例**:

```typescript
// 用戶輸入 "tx" 或 "tencent" 都能找到
const results = await Stock.search("tx", MarketType.HK);
// 返回: [{ symbol: "00700.HK", name: "騰訊控股", ... }]
```

#### `aliases` - 別名管理

**用途**: 處理同一公司在不同市場的代碼

-   騰訊: `0700` (簡寫), `00700` (完整), `TCEHY` (美國 ADR)
-   阿里巴巴: `9988` (港股), `BABA` (美股)

### 狀態管理層

```typescript
{
    isActive: boolean;      // 是否啟用
    isDelisted: boolean;    // 是否已下市
    delistedDate?: Date;    // 下市日期
}
```

**使用場景**:

1. **暫停交易**: `isActive = false` (但 `isDelisted = false`)
2. **已下市**: `isActive = false` 且 `isDelisted = true`
3. **正常交易**: `isActive = true`

**好處**:

-   保留歷史數據 (不刪除下市股票)
-   搜尋時自動過濾非活躍股票
-   支援歷史分析查詢

### 資料來源層

```typescript
{
    dataSource: string;                          // 資料來源
    lastSyncedAt?: Date;                         // 最後同步時間
    syncStatus?: "success" | "failed" | "pending";
    syncError?: string;                          // 同步錯誤
}
```

**同步策略**:

```mermaid
graph LR
    A[定期任務] --> B{檢查 lastSyncedAt}
    B -->|超過 7 天| C[標記為 pending]
    C --> D[從外部 API 獲取]
    D -->|成功| E[更新資料 + success]
    D -->|失敗| F[記錄錯誤 + failed]
    E --> G[更新 lastSyncedAt]
    F --> G
```

**實際應用**:

```typescript
// 查詢需要同步的股票
const needSync = await Stock.find({
    $or: [{ lastSyncedAt: { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }, { syncStatus: "failed" }],
    isActive: true,
}).limit(100);

// 批量同步
for (const stock of needSync) {
    await syncStockData(stock);
}
```

### 使用統計層

```typescript
{
    searchCount: number;        // 被搜尋次數
    analysisCount: number;      // 被分析次數
    lastSearchedAt?: Date;      // 最後搜尋時間
    lastAnalyzedAt?: Date;      // 最後分析時間
}
```

**用途**:

1. **熱門排序**

    ```typescript
    // 搜尋結果按熱門度排序
    const results = await Stock.search("tech").sort({ searchCount: -1 });
    ```

2. **快取策略**

    ```typescript
    // 熱門股票優先快取
    const hotStocks = await Stock.find().sort({ searchCount: -1 }).limit(100);
    ```

3. **使用分析**
    ```typescript
    // 分析用戶偏好
    const popularInMarket = await Stock.getPopular(MarketType.US, 20);
    ```

---

## 索引策略

### 為什麼需要這些索引?

#### 1. 唯一性索引

```typescript
{ market: 1, symbol: 1 }, { unique: true }
```

-   **目的**: 防止同一市場重複股票
-   **查詢**: `db.stocks.find({ market: "US", symbol: "AAPL" })`
-   **效能**: O(log n)

#### 2. 搜尋優化索引

```typescript
{ market: 1, isActive: 1, searchCount: -1 }
```

-   **目的**: 支援按市場、狀態、熱門度查詢
-   **查詢**: 搜尋時優先顯示熱門股票
-   **效能**: 避免全表掃描

#### 3. 同步狀態索引

```typescript
{ syncStatus: 1, lastSyncedAt: 1 }
```

-   **目的**: 快速找到需要同步的股票
-   **查詢**: 定期同步任務
-   **效能**: 支援批量操作

#### 4. 全文搜尋索引

```typescript
{ name: "text", nameZh: "text" }
```

-   **目的**: 支援模糊搜尋
-   **查詢**: `db.stocks.find({ $text: { $search: "apple" } })`
-   **效能**: MongoDB 內建全文索引

### 索引權衡

**優點**:

-   ✅ 大幅提升查詢速度
-   ✅ 支援複雜查詢場景

**缺點**:

-   ⚠️ 增加寫入成本 (每次寫入需更新索引)
-   ⚠️ 佔用額外儲存空間

**結論**: 對於讀多寫少的股票資料,索引是必要的

---

## Instance Methods (實例方法)

### 為什麼需要實例方法?

**封裝業務邏輯** - 將常用操作封裝到模型中

#### 1. 增加搜尋計數

```typescript
StockSchema.methods.incrementSearchCount = async function () {
    this.searchCount += 1;
    this.lastSearchedAt = new Date();
    await this.save();
};

// 使用
const stock = await Stock.findOne({ symbol: "AAPL" });
await stock.incrementSearchCount();
```

**好處**:

-   邏輯集中管理
-   自動更新時間戳
-   避免重複程式碼

#### 2. 標記為已下市

```typescript
StockSchema.methods.markAsDelisted = async function (date?: Date) {
    this.isDelisted = true;
    this.isActive = false;
    this.delistedDate = date || new Date();
    await this.save();
};

// 使用
const stock = await Stock.findOne({ symbol: "DELISTED" });
await stock.markAsDelisted();
```

**好處**:

-   確保狀態一致性
-   簡化調用程式碼

---

## Static Methods (靜態方法)

### 為什麼需要靜態方法?

**提供高級查詢功能** - 封裝複雜的查詢邏輯

#### 1. 智能搜尋

```typescript
StockSchema.statics.search = async function (query: string, market?: MarketType, limit: number = 20) {
    const searchRegex = new RegExp(query, "i");
    const filter: any = { isActive: true };

    if (market) filter.market = market;

    filter.$or = [{ symbol: searchRegex }, { name: searchRegex }, { nameEn: searchRegex }, { nameZh: searchRegex }, { aliases: searchRegex }, { searchTerms: searchRegex }];

    return this.find(filter).sort({ searchCount: -1, symbol: 1 }).limit(limit);
};
```

**使用範例**:

```typescript
// 搜尋美股中包含 "app" 的股票
const results = await Stock.search("app", MarketType.US);
// 返回: [AAPL, SNAP, ZAPP, ...]

// 搜尋港股中包含 "騰訊" 的股票
const results = await Stock.search("騰訊", MarketType.HK);
// 返回: [00700.HK]

// 搜尋所有市場
const results = await Stock.search("tesla");
// 返回: [TSLA, ...]
```

**搜尋邏輯**:

1. 多欄位搜尋 (`$or` 查詢)
2. 不區分大小寫 (RegExp with `i` flag)
3. 只搜尋活躍股票 (`isActive: true`)
4. 按熱門度排序 (`searchCount: -1`)

#### 2. 獲取熱門股票

```typescript
StockSchema.statics.getPopular = async function (market?: MarketType, limit: number = 10) {
    const filter: any = { isActive: true };
    if (market) filter.market = market;

    return this.find(filter).sort({ searchCount: -1 }).limit(limit);
};
```

**使用場景**:

-   首頁推薦
-   搜尋建議
-   熱門榜單

---

## 與現有系統整合

### 1. AnalysisRequest 關聯

```typescript
// 修改 AnalysisRequest Schema
export const AnalysisRequestSchema = new mongoose.Schema({
    // ... 現有欄位
    stockId: {
        type: Schema.Types.ObjectId,
        ref: "Stock",
        index: true, // 新增索引
    },
    // ...
});

// 創建分析時自動關聯
async function createAnalysisRequest(ticker: string, market: MarketType) {
    // 1. 查找或創建股票記錄
    let stock = await Stock.findOne({ symbol: ticker, market });

    if (!stock) {
        // 從外部 API 獲取並創建
        const stockData = await fetchStockFromAPI(ticker, market);
        stock = await Stock.create(stockData);
    }

    // 2. 更新使用統計
    await stock.incrementAnalysisCount();

    // 3. 創建分析請求
    const request = await AnalysisRequest.create({
        ticker,
        market,
        stockId: stock._id, // 關聯
        // ... 其他欄位
    });

    return request;
}
```

**好處**:

-   可以通過 `populate` 獲取完整股票資訊
-   支援股票維度的分析統計
-   數據關聯更清晰

### 2. 搜尋 API 混合策略

```typescript
// 優先使用本地資料庫,備援外部 API
export const searchStocks = async (query: string, market?: MarketContext): Promise<StockSearchResult[]> => {
    try {
        // 1. 本地資料庫搜尋
        const localResults = await Stock.search(query, market?.marketType, 20);

        // 2. 如果本地有足夠結果,直接返回
        if (localResults.length >= 5) {
            return localResults.map(formatStockResult);
        }

        // 3. 本地結果不足,補充外部 API
        const externalResults = await routeToVendor("search_stocks", query, market);

        // 4. 合併結果 (去重)
        const combined = mergeResults(localResults, externalResults);

        // 5. 背景任務:將外部結果存入資料庫
        saveStocksToDatabase(externalResults).catch(console.error);

        return combined;
    } catch (error) {
        console.error("搜尋錯誤:", error);
        return [];
    }
};
```

**優勢**:

-   快速響應 (本地資料庫)
-   完整覆蓋 (外部 API 補充)
-   逐步建立本地資料庫

---

## 資料遷移策略

### 初始化資料

```typescript
// scripts/initStocks.ts
import { Stock } from "@/models/Stock";
import { MarketType } from "@/types";

async function initializeStocks() {
    // 1. 美股 - 從 S&P 500 開始
    const sp500 = await fetchSP500List();
    for (const stock of sp500) {
        await Stock.findOneAndUpdate(
            { symbol: stock.symbol, market: MarketType.US },
            {
                ...stock,
                dataSource: "alpha_vantage",
                isActive: true,
            },
            { upsert: true }
        );
    }

    // 2. 港股 - 從恆生指數開始
    const hsi = await fetchHSIList();
    for (const stock of hsi) {
        await Stock.findOneAndUpdate(
            { symbol: stock.symbol, market: MarketType.HK },
            {
                ...stock,
                dataSource: "yfinance",
                isActive: true,
            },
            { upsert: true }
        );
    }

    console.log("初始化完成");
}
```

### 定期同步

```typescript
// services/stockSync.ts
import cron from "node-cron";

// 每天凌晨 2 點同步
cron.schedule("0 2 * * *", async () => {
    console.log("開始同步股票資料...");

    // 查找需要同步的股票 (7 天未更新)
    const needSync = await Stock.find({
        lastSyncedAt: {
            $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
        isActive: true,
    }).limit(1000); // 每次最多 1000 筆

    for (const stock of needSync) {
        try {
            const updated = await fetchStockData(stock.symbol, stock.market);
            await stock.updateOne({
                ...updated,
                syncStatus: "success",
                lastSyncedAt: new Date(),
            });
        } catch (error) {
            await stock.updateOne({
                syncStatus: "failed",
                syncError: error.message,
            });
        }
    }

    console.log(`同步完成: ${needSync.length} 筆`);
});
```

---

## 總結

### Stock 資料模型的核心價值

1. **統一管理** - 所有股票資訊集中管理
2. **高效搜尋** - 多層次索引 + 預處理關鍵字
3. **智能快取** - 減少外部 API 調用
4. **可追溯性** - 完整的使用統計和同步記錄
5. **可擴展性** - 靈活的 metadata 結構

### 與現有系統的協同

-   ✅ 與 `AnalysisRequest` 無縫整合
-   ✅ 與現有搜尋 API 兼容
-   ✅ 支援現有的供應商路由系統
-   ✅ 遵循現有的架構模式

### 下一步

1. 實現 Stock Model
2. 創建管理 API
3. 建立前端整合
4. 初始化資料
5. 測試驗證

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
