# 股票同步腳本實作計畫

## 概述

建立定期同步腳本,從官方資料來源(SEC EDGAR、港交所、新浪財經)批量抓取股票清單並寫入 MongoDB,大幅提升搜尋效能並降低對外部 API 的依賴。

## 目標

-   ✅ 建立完整的股票資料庫 (美股、港股、A 股)
-   ✅ 搜尋速度提升 10-50 倍 (500ms → 10-50ms)
-   ✅ 減少外部 API 呼叫 95%+
-   ✅ 保持資料新鮮度 (定期自動同步)
-   ✅ 保留外部 API fallback 機制

---

## 技術架構

### 資料流程

```
┌─────────────────────────────────────────────────────────────┐
│                        搜尋請求                              │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                   本地 MongoDB 搜尋                          │
│                    (主要資料來源)                            │
└─────────────────────────────────────────────────────────────┘
                              ↓
                         找到結果?
                    ┌──────┴──────┐
                   是              否
                    ↓               ↓
            ┌──────────┐    ┌─────────────────┐
            │ 返回結果 │    │ 外部 API Fallback│
            └──────────┘    │ (yfinance/alpha) │
                            └─────────────────┘
                                     ↓
                            ┌─────────────────┐
                            │ 自動儲存到 DB   │
                            │  (學習機制)     │
                            └─────────────────┘
                                     ↓
                            ┌─────────────────┐
                            │   返回結果      │
                            └─────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    定期同步腳本                              │
│         (每天/每週自動執行,保持資料最新)                     │
└─────────────────────────────────────────────────────────────┘
```

### 資料來源

| 市場 | 資料來源    | 格式  | 數量    | 同步頻率 |
| ---- | ----------- | ----- | ------- | -------- |
| 美股 | SEC EDGAR   | JSON  | ~13,000 | 每週一次 |
| 港股 | 港交所 HKEX | Excel | ~2,500  | 每週一次 |
| A 股 | 新浪財經    | JSON  | ~5,000  | 每天一次 |

---

## 檔案結構

```
server/
├── scripts/
│   └── sync-stocks/
│       ├── index.ts                 # 主入口,統一執行所有同步
│       ├── sync-us-stocks.ts        # 美股同步 (SEC EDGAR)
│       ├── sync-hk-stocks.ts        # 港股同步 (HKEX)
│       ├── sync-cn-stocks.ts        # A 股同步 (新浪財經)
│       ├── utils/
│       │   ├── logger.ts            # 日誌工具
│       │   ├── retry.ts             # 重試機制
│       │   └── progress.ts          # 進度追蹤
│       └── types.ts                 # 共用型別定義
│
├── src/
│   ├── models/
│   │   └── Stock.ts                 # (已存在) 需要更新 dataSource enum
│   │
│   ├── services/
│   │   ├── stockSearch.ts           # (已存在) 保持不變
│   │   └── stockSync/
│   │       ├── SyncService.ts       # 同步服務 (供 API 呼叫)
│   │       └── SyncScheduler.ts     # 排程服務
│   │
│   └── routes/
│       └── admin.ts                 # 管理 API (查看同步狀態、手動觸發)
│
└── package.json                     # 新增 scripts 和 dependencies
```

---

## 實作步驟

### 階段 1: 準備工作 (30 分鐘)

#### 1.1 安裝依賴套件

```bash
npm install --save xlsx node-cron
npm install --save-dev @types/node-cron
```

**套件說明**:

-   `xlsx`: 解析港交所的 Excel 檔案
-   `node-cron`: 定期排程執行同步

#### 1.2 更新 Stock Model

**檔案**: `server/src/models/Stock.ts`

**修改內容**:

```typescript
// 更新 dataSource enum,加入新的資料來源
dataSource: {
    type: String,
    required: true,
    enum: [
        "yfinance",
        "alpha_vantage",
        "aastocks",
        "manual",
        "api",
        "sec_edgar",      // 新增
        "hkex",           // 新增
        "sina_finance"    // 新增
    ],
    default: "manual",
},
```

#### 1.3 建立目錄結構

```bash
mkdir -p server/scripts/sync-stocks/utils
```

---

### 階段 2: 實作同步腳本 (4-5 小時)

#### 2.1 共用工具 (30 分鐘)

##### `scripts/sync-stocks/types.ts`

```typescript
export interface SyncResult {
    success: boolean;
    market: string;
    source: string;
    totalProcessed: number;
    successCount: number;
    failedCount: number;
    duration: number;
    error?: string;
}

export interface StockData {
    symbol: string;
    name: string;
    market: string;
    exchange: string;
    type: string;
    currency: string;
    dataSource: string;
    metadata?: {
        marketCap?: number;
        sector?: string;
        industry?: string;
        [key: string]: any;
    };
}
```

##### `scripts/sync-stocks/utils/logger.ts`

```typescript
export class SyncLogger {
    private context: string;

    constructor(context: string) {
        this.context = context;
    }

    info(message: string, data?: any) {
        console.log(`[${this.context}] ℹ️  ${message}`, data || "");
    }

    success(message: string, data?: any) {
        console.log(`[${this.context}] ✅ ${message}`, data || "");
    }

    warn(message: string, data?: any) {
        console.warn(`[${this.context}] ⚠️  ${message}`, data || "");
    }

    error(message: string, error?: any) {
        console.error(`[${this.context}] ❌ ${message}`, error || "");
    }

    progress(current: number, total: number, message?: string) {
        const percentage = ((current / total) * 100).toFixed(1);
        console.log(`[${this.context}] 📊 Progress: ${current}/${total} (${percentage}%) ${message || ""}`);
    }
}
```

##### `scripts/sync-stocks/utils/retry.ts`

```typescript
export async function retryWithBackoff<T>(fn: () => Promise<T>, maxRetries: number = 3, initialDelay: number = 1000): Promise<T> {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error) {
            if (i === maxRetries - 1) throw error;

            const delay = initialDelay * Math.pow(2, i);
            console.warn(`Retry attempt ${i + 1}/${maxRetries} after ${delay}ms`);
            await sleep(delay);
        }
    }
    throw new Error("Max retries exceeded");
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
```

#### 2.2 美股同步 - SEC EDGAR (1 小時)

##### `scripts/sync-stocks/sync-us-stocks.ts`

```typescript
import fetch from "node-fetch";
import { Stock } from "../src/models/Stock";
import { SyncLogger } from "./utils/logger";
import { retryWithBackoff } from "./utils/retry";
import { SyncResult, StockData } from "./types";

const logger = new SyncLogger("US-Stocks");
const SEC_URL = "https://www.sec.gov/files/company_tickers.json";

interface SECCompany {
    cik_str: number;
    ticker: string;
    title: string;
}

export async function syncUSStocks(): Promise<SyncResult> {
    const startTime = Date.now();
    logger.info("開始同步美股資料...");

    try {
        // 1. 下載 SEC 資料
        logger.info("正在下載 SEC EDGAR 資料...");
        const response = await retryWithBackoff(() =>
            fetch(SEC_URL, {
                headers: {
                    "User-Agent": "TradingAgent/1.0 (your-email@example.com)",
                },
            })
        );

        if (!response.ok) {
            throw new Error(`SEC API 返回錯誤: ${response.status}`);
        }

        const data: Record<string, SECCompany> = await response.json();
        const companies = Object.values(data);

        logger.info(`成功下載 ${companies.length} 檔美股資料`);

        // 2. 批量儲存到資料庫
        let successCount = 0;
        let failedCount = 0;

        for (let i = 0; i < companies.length; i++) {
            const company = companies[i];

            try {
                await Stock.findOneAndUpdate(
                    { symbol: company.ticker, market: "US" },
                    {
                        name: company.title,
                        market: "US",
                        exchange: "UNKNOWN", // SEC 不提供交易所資訊
                        type: "stock",
                        currency: "USD",
                        dataSource: "sec_edgar",
                        metadata: {
                            cik: company.cik_str.toString(),
                        },
                        isActive: true,
                        lastSyncedAt: new Date(),
                        syncStatus: "success",
                    },
                    { upsert: true, setDefaultsOnInsert: true }
                );

                successCount++;

                // 每 1000 筆顯示進度
                if ((i + 1) % 1000 === 0) {
                    logger.progress(i + 1, companies.length);
                }
            } catch (error) {
                logger.warn(`儲存失敗: ${company.ticker}`, error);
                failedCount++;
            }
        }

        const duration = Date.now() - startTime;
        logger.success(`美股同步完成! 成功: ${successCount}, 失敗: ${failedCount}, 耗時: ${(duration / 1000).toFixed(2)}s`);

        return {
            success: true,
            market: "US",
            source: "sec_edgar",
            totalProcessed: companies.length,
            successCount,
            failedCount,
            duration,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error("美股同步失敗", error);

        return {
            success: false,
            market: "US",
            source: "sec_edgar",
            totalProcessed: 0,
            successCount: 0,
            failedCount: 0,
            duration,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
```

#### 2.3 A 股同步 - 新浪財經 (1.5 小時)

##### `scripts/sync-stocks/sync-cn-stocks.ts`

```typescript
import fetch from "node-fetch";
import { Stock } from "../src/models/Stock";
import { SyncLogger } from "./utils/logger";
import { retryWithBackoff } from "./utils/retry";
import { SyncResult } from "./types";

const logger = new SyncLogger("CN-Stocks");

interface SinaStock {
    symbol: string;
    code: string;
    name: string;
    trade: string;
    mktcap: string;
    per: string;
    pb: string;
    [key: string]: any;
}

interface MarketNode {
    node: string;
    exchange: string;
    name: string;
}

const MARKETS: MarketNode[] = [
    { node: "sh_a", exchange: "SSE", name: "上海主板" },
    { node: "sz_a", exchange: "SZSE", name: "深圳主板" },
    { node: "cyb", exchange: "SZSE", name: "创业板" },
    { node: "kcb", exchange: "SSE", name: "科创板" },
];

async function fetchMarketStocks(market: MarketNode): Promise<SinaStock[]> {
    const allStocks: SinaStock[] = [];
    let page = 1;
    const pageSize = 500;

    logger.info(`開始抓取 ${market.name} 資料...`);

    while (true) {
        const url = `http://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData?page=${page}&num=${pageSize}&sort=symbol&asc=1&node=${market.node}&symbol=&_s_r_a=init`;

        try {
            const response = await retryWithBackoff(() => fetch(url));
            const text = await response.text();

            // 新浪 API 返回的是 JSON 字串,需要解析
            if (!text || text.trim() === "" || text === "null") {
                logger.info(`${market.name} 第 ${page} 頁無資料,抓取完成`);
                break;
            }

            const stocks: SinaStock[] = JSON.parse(text);

            if (!stocks || stocks.length === 0) {
                break;
            }

            allStocks.push(...stocks);
            logger.info(`${market.name} 第 ${page} 頁: ${stocks.length} 檔股票`);

            page++;

            // 避免請求過快,稍微延遲
            await new Promise((resolve) => setTimeout(resolve, 200));
        } catch (error) {
            logger.error(`抓取 ${market.name} 第 ${page} 頁失敗`, error);
            break;
        }
    }

    logger.success(`${market.name} 共抓取 ${allStocks.length} 檔股票`);
    return allStocks;
}

export async function syncCNStocks(): Promise<SyncResult> {
    const startTime = Date.now();
    logger.info("開始同步 A 股資料...");

    let totalProcessed = 0;
    let successCount = 0;
    let failedCount = 0;

    try {
        // 逐個市場抓取
        for (const market of MARKETS) {
            const stocks = await fetchMarketStocks(market);

            for (const stock of stocks) {
                try {
                    await Stock.findOneAndUpdate(
                        { symbol: stock.code, market: "CN" },
                        {
                            name: stock.name,
                            market: "CN",
                            exchange: market.exchange,
                            type: "stock",
                            currency: "CNY",
                            dataSource: "sina_finance",
                            metadata: {
                                marketCap: stock.mktcap ? parseFloat(stock.mktcap) : undefined,
                                pe: stock.per ? parseFloat(stock.per) : undefined,
                                pb: stock.pb ? parseFloat(stock.pb) : undefined,
                            },
                            isActive: true,
                            lastSyncedAt: new Date(),
                            syncStatus: "success",
                        },
                        { upsert: true, setDefaultsOnInsert: true }
                    );

                    successCount++;
                    totalProcessed++;
                } catch (error) {
                    logger.warn(`儲存失敗: ${stock.code} - ${stock.name}`, error);
                    failedCount++;
                    totalProcessed++;
                }
            }
        }

        const duration = Date.now() - startTime;
        logger.success(`A 股同步完成! 成功: ${successCount}, 失敗: ${failedCount}, 耗時: ${(duration / 1000).toFixed(2)}s`);

        return {
            success: true,
            market: "CN",
            source: "sina_finance",
            totalProcessed,
            successCount,
            failedCount,
            duration,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error("A 股同步失敗", error);

        return {
            success: false,
            market: "CN",
            source: "sina_finance",
            totalProcessed,
            successCount,
            failedCount,
            duration,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
```

#### 2.4 港股同步 - HKEX (1.5 小時)

##### `scripts/sync-stocks/sync-hk-stocks.ts`

```typescript
import fetch from "node-fetch";
import * as XLSX from "xlsx";
import { Stock } from "../src/models/Stock";
import { SyncLogger } from "./utils/logger";
import { retryWithBackoff } from "./utils/retry";
import { SyncResult } from "./types";

const logger = new SyncLogger("HK-Stocks");
const HKEX_URL = "https://www.hkex.com.hk/eng/services/trading/securities/securitieslists/ListOfSecurities.xlsx";

export async function syncHKStocks(): Promise<SyncResult> {
    const startTime = Date.now();
    logger.info("開始同步港股資料...");

    try {
        // 1. 下載 Excel 檔案
        logger.info("正在下載 HKEX Excel 檔案...");
        const response = await retryWithBackoff(() => fetch(HKEX_URL));

        if (!response.ok) {
            throw new Error(`HKEX 返回錯誤: ${response.status}`);
        }

        const buffer = await response.arrayBuffer();
        logger.info("Excel 檔案下載完成,開始解析...");

        // 2. 解析 Excel
        const workbook = XLSX.read(buffer, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data: any[] = XLSX.utils.sheet_to_json(worksheet);

        logger.info(`成功解析 ${data.length} 筆港股資料`);

        // 3. 儲存到資料庫
        let successCount = 0;
        let failedCount = 0;

        for (let i = 0; i < data.length; i++) {
            const row = data[i];

            try {
                // Excel 欄位名稱可能不同,需要根據實際情況調整
                // 常見欄位: Stock Code, Name of Securities, Category
                const stockCode = row["Stock Code"] || row["Code"] || row["股份代號"];
                const stockName = row["Name of Securities"] || row["Name"] || row["證券名稱"];
                const category = row["Category"] || row["Board Lot"] || "";

                if (!stockCode || !stockName) {
                    logger.warn(`跳過無效資料: ${JSON.stringify(row)}`);
                    continue;
                }

                // 格式化股票代碼 (港股代碼格式: 00700.HK)
                const formattedCode = String(stockCode).padStart(5, "0");

                await Stock.findOneAndUpdate(
                    { symbol: formattedCode, market: "HK" },
                    {
                        name: stockName,
                        market: "HK",
                        exchange: "HKEX",
                        type: "stock",
                        currency: "HKD",
                        dataSource: "hkex",
                        metadata: {
                            category: category,
                        },
                        isActive: true,
                        lastSyncedAt: new Date(),
                        syncStatus: "success",
                    },
                    { upsert: true, setDefaultsOnInsert: true }
                );

                successCount++;

                if ((i + 1) % 500 === 0) {
                    logger.progress(i + 1, data.length);
                }
            } catch (error) {
                logger.warn(`儲存失敗: ${row}`, error);
                failedCount++;
            }
        }

        const duration = Date.now() - startTime;
        logger.success(`港股同步完成! 成功: ${successCount}, 失敗: ${failedCount}, 耗時: ${(duration / 1000).toFixed(2)}s`);

        return {
            success: true,
            market: "HK",
            source: "hkex",
            totalProcessed: data.length,
            successCount,
            failedCount,
            duration,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error("港股同步失敗", error);

        return {
            success: false,
            market: "HK",
            source: "hkex",
            totalProcessed: 0,
            successCount: 0,
            failedCount: 0,
            duration,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
```

#### 2.5 主入口 (30 分鐘)

##### `scripts/sync-stocks/index.ts`

```typescript
import mongoose from "mongoose";
import { syncUSStocks } from "./sync-us-stocks";
import { syncHKStocks } from "./sync-hk-stocks";
import { syncCNStocks } from "./sync-cn-stocks";
import { SyncResult } from "./types";

async function connectDB() {
    const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/trading-agent";
    await mongoose.connect(mongoUri);
    console.log("✅ MongoDB 連線成功");
}

async function disconnectDB() {
    await mongoose.disconnect();
    console.log("✅ MongoDB 連線已關閉");
}

async function main() {
    console.log("🚀 開始股票資料同步...\n");
    const startTime = Date.now();

    try {
        await connectDB();

        const results: SyncResult[] = [];

        // 並行執行所有同步 (可以根據需要改為序列執行)
        const [usResult, hkResult, cnResult] = await Promise.all([syncUSStocks(), syncHKStocks(), syncCNStocks()]);

        results.push(usResult, hkResult, cnResult);

        // 輸出總結
        console.log("\n" + "=".repeat(60));
        console.log("📊 同步結果總結");
        console.log("=".repeat(60));

        let totalSuccess = 0;
        let totalFailed = 0;

        results.forEach((result) => {
            const status = result.success ? "✅" : "❌";
            console.log(`\n${status} ${result.market} (${result.source})`);
            console.log(`   處理: ${result.totalProcessed} 檔`);
            console.log(`   成功: ${result.successCount} 檔`);
            console.log(`   失敗: ${result.failedCount} 檔`);
            console.log(`   耗時: ${(result.duration / 1000).toFixed(2)}s`);
            if (result.error) {
                console.log(`   錯誤: ${result.error}`);
            }

            totalSuccess += result.successCount;
            totalFailed += result.failedCount;
        });

        const totalDuration = Date.now() - startTime;
        console.log("\n" + "=".repeat(60));
        console.log(`✅ 全部同步完成!`);
        console.log(`   總成功: ${totalSuccess} 檔`);
        console.log(`   總失敗: ${totalFailed} 檔`);
        console.log(`   總耗時: ${(totalDuration / 1000).toFixed(2)}s`);
        console.log("=".repeat(60) + "\n");

        await disconnectDB();
        process.exit(0);
    } catch (error) {
        console.error("❌ 同步過程發生錯誤:", error);
        await disconnectDB();
        process.exit(1);
    }
}

// 執行主函式
main();
```

---

### 階段 3: 排程和服務 (1-1.5 小時)

#### 3.1 同步服務

##### `server/src/services/stockSync/SyncService.ts`

```typescript
import { syncUSStocks } from "../../../scripts/sync-stocks/sync-us-stocks";
import { syncHKStocks } from "../../../scripts/sync-stocks/sync-hk-stocks";
import { syncCNStocks } from "../../../scripts/sync-stocks/sync-cn-stocks";
import { SyncResult } from "../../../scripts/sync-stocks/types";

export class StockSyncService {
    async syncAll(): Promise<SyncResult[]> {
        const [usResult, hkResult, cnResult] = await Promise.all([syncUSStocks(), syncHKStocks(), syncCNStocks()]);

        return [usResult, hkResult, cnResult];
    }

    async syncMarket(market: "US" | "HK" | "CN"): Promise<SyncResult> {
        switch (market) {
            case "US":
                return await syncUSStocks();
            case "HK":
                return await syncHKStocks();
            case "CN":
                return await syncCNStocks();
            default:
                throw new Error(`Unknown market: ${market}`);
        }
    }
}
```

#### 3.2 排程服務

##### `server/src/services/stockSync/SyncScheduler.ts`

```typescript
import cron from "node-cron";
import { StockSyncService } from "./SyncService";

export class StockSyncScheduler {
    private syncService: StockSyncService;
    private tasks: cron.ScheduledTask[] = [];

    constructor() {
        this.syncService = new StockSyncService();
    }

    start() {
        console.log("📅 啟動股票同步排程...");

        // 美股: 每週日凌晨 2:00 同步
        const usTask = cron.schedule("0 2 * * 0", async () => {
            console.log("🔄 開始定期同步美股...");
            await this.syncService.syncMarket("US");
        });

        // 港股: 每週日凌晨 3:00 同步
        const hkTask = cron.schedule("0 3 * * 0", async () => {
            console.log("🔄 開始定期同步港股...");
            await this.syncService.syncMarket("HK");
        });

        // A 股: 每天凌晨 2:00 同步
        const cnTask = cron.schedule("0 2 * * *", async () => {
            console.log("🔄 開始定期同步 A 股...");
            await this.syncService.syncMarket("CN");
        });

        this.tasks.push(usTask, hkTask, cnTask);
        console.log("✅ 股票同步排程已啟動");
    }

    stop() {
        this.tasks.forEach((task) => task.stop());
        console.log("⏹️  股票同步排程已停止");
    }
}
```

#### 3.3 管理 API

##### `server/src/routes/admin.ts`

```typescript
import { Router } from "express";
import { Stock } from "../models/Stock";
import { StockSyncService } from "../services/stockSync/SyncService";

const router = Router();
const syncService = new StockSyncService();

// 查看同步狀態
router.get("/sync-status", async (req, res) => {
    try {
        const stats = await Stock.aggregate([
            {
                $group: {
                    _id: { market: "$market", dataSource: "$dataSource" },
                    count: { $sum: 1 },
                    lastSync: { $max: "$lastSyncedAt" },
                    failedCount: {
                        $sum: { $cond: [{ $eq: ["$syncStatus", "failed"] }, 1, 0] },
                    },
                },
            },
            {
                $sort: { "_id.market": 1 },
            },
        ]);

        res.json({
            success: true,
            data: stats,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
});

// 手動觸發同步
router.post("/sync/:market?", async (req, res) => {
    try {
        const market = req.params.market as "US" | "HK" | "CN" | undefined;

        let results;
        if (market) {
            results = [await syncService.syncMarket(market)];
        } else {
            results = await syncService.syncAll();
        }

        res.json({
            success: true,
            data: results,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
});

export default router;
```

#### 3.4 整合到主應用

##### `server/src/index.ts` (修改)

```typescript
import { StockSyncScheduler } from "./services/stockSync/SyncScheduler";
import adminRoutes from "./routes/admin";

// ... 其他程式碼

// 註冊管理 API
app.use("/api/admin", adminRoutes);

// 啟動同步排程 (可選,根據需求決定是否啟用)
if (process.env.ENABLE_AUTO_SYNC === "true") {
    const scheduler = new StockSyncScheduler();
    scheduler.start();
}

// ... 其他程式碼
```

---

### 階段 4: 配置和文檔 (30 分鐘)

#### 4.1 更新 package.json

```json
{
    "scripts": {
        "sync:stocks": "ts-node scripts/sync-stocks/index.ts",
        "sync:us": "ts-node -e \"require('./scripts/sync-stocks/sync-us-stocks').syncUSStocks()\"",
        "sync:hk": "ts-node -e \"require('./scripts/sync-stocks/sync-hk-stocks').syncHKStocks()\"",
        "sync:cn": "ts-node -e \"require('./scripts/sync-stocks/sync-cn-stocks').syncCNStocks()\""
    }
}
```

#### 4.2 環境變數

##### `.env` (新增)

```bash
# 股票同步設定
ENABLE_AUTO_SYNC=false  # 是否啟用自動排程同步
```

#### 4.3 建立 README

##### `scripts/sync-stocks/README.md`

````markdown
# 股票資料同步腳本

## 功能

從官方資料來源批量同步股票清單到 MongoDB。

## 資料來源

-   **美股**: SEC EDGAR (~13,000 檔)
-   **港股**: 港交所 HKEX (~2,500 檔)
-   **A 股**: 新浪財經 (~5,000 檔)

## 使用方式

### 手動執行

```bash
# 同步所有市場
npm run sync:stocks

# 只同步美股
npm run sync:us

# 只同步港股
npm run sync:hk

# 只同步 A 股
npm run sync:cn
```
````

### API 觸發

```bash
# 查看同步狀態
curl http://localhost:3000/api/admin/sync-status

# 手動觸發同步 (所有市場)
curl -X POST http://localhost:3000/api/admin/sync

# 手動觸發同步 (指定市場)
curl -X POST http://localhost:3000/api/admin/sync/US
curl -X POST http://localhost:3000/api/admin/sync/HK
curl -X POST http://localhost:3000/api/admin/sync/CN
```

### 自動排程

在 `.env` 中設定:

```bash
ENABLE_AUTO_SYNC=true
```

排程時間:

-   美股: 每週日凌晨 2:00
-   港股: 每週日凌晨 3:00
-   A 股: 每天凌晨 2:00

## 注意事項

1. 首次同步可能需要 10-30 分鐘
2. 建議在離峰時段執行
3. 確保網路連線穩定
4. 港股 Excel 檔案欄位名稱可能變動,需要調整程式碼

````

---

## 驗證計畫

### 1. 單元測試

**測試檔案**: `server/scripts/sync-stocks/__tests__/sync.test.ts`

```typescript
import { syncUSStocks } from '../sync-us-stocks';
import { syncHKStocks } from '../sync-hk-stocks';
import { syncCNStocks } from '../sync-cn-stocks';
import { Stock } from '../../src/models/Stock';

describe('Stock Sync', () => {
    beforeAll(async () => {
        // 連接測試資料庫
    });

    afterAll(async () => {
        // 清理並斷開連線
    });

    test('syncUSStocks should fetch and save US stocks', async () => {
        const result = await syncUSStocks();
        expect(result.success).toBe(true);
        expect(result.successCount).toBeGreaterThan(0);

        // 驗證資料庫
        const count = await Stock.countDocuments({ market: 'US', dataSource: 'sec_edgar' });
        expect(count).toBeGreaterThan(10000);
    });

    test('syncCNStocks should fetch and save CN stocks', async () => {
        const result = await syncCNStocks();
        expect(result.success).toBe(true);
        expect(result.successCount).toBeGreaterThan(0);
    });

    test('syncHKStocks should fetch and save HK stocks', async () => {
        const result = await syncHKStocks();
        expect(result.success).toBe(true);
        expect(result.successCount).toBeGreaterThan(0);
    });
});
````

**執行方式**:

```bash
npm test -- sync.test.ts
```

### 2. 整合測試

**測試步驟**:

1. **執行同步腳本**:

    ```bash
    npm run sync:stocks
    ```

2. **驗證資料庫**:

    ```bash
    # 連接 MongoDB
    mongosh

    # 查看各市場股票數量
    use trading-agent
    db.stocks.countDocuments({ market: 'US', dataSource: 'sec_edgar' })
    db.stocks.countDocuments({ market: 'HK', dataSource: 'hkex' })
    db.stocks.countDocuments({ market: 'CN', dataSource: 'sina_finance' })

    # 查看範例資料
    db.stocks.findOne({ market: 'US' })
    db.stocks.findOne({ market: 'HK' })
    db.stocks.findOne({ market: 'CN' })
    ```

3. **測試搜尋功能**:

    ```bash
    # 測試美股搜尋
    curl "http://localhost:3000/api/stocks/search?query=AAPL&market=US"
    curl "http://localhost:3000/api/stocks/search?query=MSFT&market=US"

    # 測試港股搜尋
    curl "http://localhost:3000/api/stocks/search?query=00700&market=HK"
    curl "http://localhost:3000/api/stocks/search?query=騰訊&market=HK"

    # 測試 A 股搜尋
    curl "http://localhost:3000/api/stocks/search?query=600519&market=CN"
    curl "http://localhost:3000/api/stocks/search?query=貴州茅台&market=CN"
    ```

4. **測試管理 API**:

    ```bash
    # 查看同步狀態
    curl "http://localhost:3000/api/admin/sync-status"

    # 手動觸發同步
    curl -X POST "http://localhost:3000/api/admin/sync/US"
    ```

### 3. 效能測試

**測試腳本**: `server/scripts/test-search-performance.ts`

```typescript
import { Stock } from "../src/models/Stock";
import { searchStocks } from "../src/services/stockSearch";

async function testSearchPerformance() {
    const testQueries = [
        { query: "AAPL", market: "US" },
        { query: "MSFT", market: "US" },
        { query: "00700", market: "HK" },
        { query: "騰訊", market: "HK" },
        { query: "600519", market: "CN" },
        { query: "茅台", market: "CN" },
    ];

    console.log("🔍 搜尋效能測試\n");

    for (const test of testQueries) {
        const start = Date.now();
        const results = await searchStocks(test.query, { marketType: test.market });
        const duration = Date.now() - start;

        console.log(`查詢: "${test.query}" (${test.market})`);
        console.log(`  結果數: ${results.length}`);
        console.log(`  耗時: ${duration}ms`);
        console.log(`  來源: ${results[0]?.dataSource || "N/A"}\n`);
    }
}

testSearchPerformance();
```

**執行方式**:

```bash
ts-node server/scripts/test-search-performance.ts
```

**預期結果**:

-   搜尋耗時: < 50ms (本地資料庫)
-   結果數: > 0
-   來源: sec_edgar / hkex / sina_finance

### 4. 手動驗證清單

-   [ ] 美股同步成功,資料庫有 10,000+ 筆資料
-   [ ] 港股同步成功,資料庫有 2,000+ 筆資料
-   [ ] A 股同步成功,資料庫有 4,000+ 筆資料
-   [ ] 搜尋熱門美股 (AAPL, MSFT) 速度 < 50ms
-   [ ] 搜尋熱門港股 (00700, 09988) 速度 < 50ms
-   [ ] 搜尋熱門 A 股 (600519, 000001) 速度 < 50ms
-   [ ] 搜尋冷門股票仍可透過外部 API fallback 找到
-   [ ] 管理 API 可正常查看同步狀態
-   [ ] 管理 API 可手動觸發同步
-   [ ] 排程功能可正常啟動和停止

---

## 風險與注意事項

### 潛在風險

1. **資料來源格式變更**

    - 風險: 中
    - 緩解: 加入版本檢查,定期測試

2. **網路連線問題**

    - 風險: 中
    - 緩解: 重試機制,錯誤處理

3. **港股 Excel 欄位變動**

    - 風險: 高
    - 緩解: 需要定期檢查並更新欄位對應

4. **資料庫效能影響**
    - 風險: 低
    - 緩解: 離峰時段執行,批量操作優化

### 注意事項

1. **首次同步時間較長** (10-30 分鐘)

    - 建議在離峰時段執行
    - 確保網路連線穩定

2. **SEC API 需要 User-Agent**

    - 必須在請求中加入 User-Agent header
    - 建議使用真實的 email

3. **新浪 API 可能有反爬蟲**

    - 加入適當的延遲 (200ms)
    - 避免過於頻繁的請求

4. **MongoDB 索引**
    - 確保 `{ market: 1, symbol: 1 }` 唯一索引存在
    - 確保 `{ market: 1, isActive: 1, searchCount: -1 }` 索引存在

---

## 時程規劃

| 階段 | 工作內容                        | 預估時間   | 累計時間     |
| ---- | ------------------------------- | ---------- | ------------ |
| 1    | 準備工作 (安裝套件、更新 Model) | 30 分鐘    | 0.5 小時     |
| 2    | 實作同步腳本 (US/HK/CN)         | 4-5 小時   | 4.5-5.5 小時 |
| 3    | 排程和服務 (API/Scheduler)      | 1-1.5 小時 | 5.5-7 小時   |
| 4    | 配置和文檔                      | 30 分鐘    | 6-7.5 小時   |
| 5    | 測試和驗證                      | 1-1.5 小時 | 7-9 小時     |

**總計**: 7-9 小時

---

## 下一步行動

實作完成後,建議進行以下優化:

1. **監控和告警**

    - 加入同步失敗告警
    - 記錄同步歷史

2. **增量同步**

    - 只更新變動的股票
    - 減少同步時間

3. **資料驗證**

    - 驗證資料完整性
    - 檢查異常資料

4. **效能優化**
    - 批量插入優化
    - 並行處理優化

---

**計畫撰寫日期**: 2025-12-10  
**預計開始日期**: 待確認  
**預計完成日期**: 待確認
