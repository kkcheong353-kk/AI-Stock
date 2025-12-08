# 股票資料來源策略

## 資料來源概覽

根據研究,我們有以下幾種資料來源選項:

### 方案一:即時 API 搜尋 (推薦用於搜尋功能)

使用外部 API 即時搜尋股票資訊

#### 1.1 Alpha Vantage SYMBOL_SEARCH API

**API 端點**: `https://www.alphavantage.co/query?function=SYMBOL_SEARCH`

**功能**:

-   ✅ 關鍵字搜尋股票代碼
-   ✅ 返回公司名稱、代碼、類型、地區
-   ✅ 支援美股市場

**範例請求**:

```
GET https://www.alphavantage.co/query
  ?function=SYMBOL_SEARCH
  &keywords=microsoft
  &apikey=YOUR_API_KEY
```

**範例回應**:

```json
{
    "bestMatches": [
        {
            "1. symbol": "MSFT",
            "2. name": "Microsoft Corporation",
            "3. type": "Equity",
            "4. region": "United States",
            "5. marketOpen": "09:30",
            "6. marketClose": "16:00",
            "7. timezone": "UTC-04",
            "8. currency": "USD",
            "9. matchScore": "1.0000"
        }
    ]
}
```

**優點**:

-   ✅ 即時搜尋,資料最新
-   ✅ 官方 API,資料準確
-   ✅ 包含匹配分數

**缺點**:

-   ⚠️ 僅支援美股
-   ⚠️ 需要 API Key
-   ⚠️ 有請求限制 (免費版 25 requests/day)

**實現程式碼**:

```typescript
// server/src/integrations/alpha_vantage/alpha_vantage_search.ts

import { makeApiRequest } from "./alpha_vantage_common";

export interface AlphaVantageSearchResult {
    symbol: string;
    name: string;
    type: string;
    region: string;
    currency: string;
    matchScore: string;
}

export async function searchSymbols(keywords: string): Promise<AlphaVantageSearchResult[]> {
    const params = {
        keywords: keywords,
    };

    const response = await makeApiRequest("SYMBOL_SEARCH", params);
    const data = JSON.parse(response);

    if (!data.bestMatches) {
        return [];
    }

    return data.bestMatches.map((match: any) => ({
        symbol: match["1. symbol"],
        name: match["2. name"],
        type: match["3. type"],
        region: match["4. region"],
        currency: match["8. currency"],
        matchScore: match["9. matchScore"],
    }));
}
```

#### 1.2 yfinance Search API

**功能**:

-   ✅ 支援多市場 (US, HK, CN)
-   ✅ Python 庫,易於使用
-   ✅ 無 API Key 限制

**範例程式碼** (Python):

```python
import yfinance as yf

# 搜尋股票
search = yf.Search("apple")
quotes = search.quotes  # 返回搜尋結果列表
```

**Node.js 實現** (使用 yahoo-finance2):

```typescript
// server/src/integrations/yfinance/yfinance_search.ts

import { yf } from "./yfinance_common";

export interface YFinanceSearchResult {
    symbol: string;
    name: string;
    exchange: string;
    type: string;
}

export async function searchSymbols(query: string): Promise<YFinanceSearchResult[]> {
    try {
        // yahoo-finance2 提供 search 功能
        const results = await yf.search(query);

        return results.quotes.map((quote: any) => ({
            symbol: quote.symbol,
            name: quote.longname || quote.shortname,
            exchange: quote.exchange,
            type: quote.quoteType,
        }));
    } catch (error) {
        console.error("yfinance search error:", error);
        return [];
    }
}
```

**優點**:

-   ✅ 支援多市場
-   ✅ 無請求限制
-   ✅ 免費使用

**缺點**:

-   ⚠️ 非官方 API,可能不穩定
-   ⚠️ 搜尋結果可能不如 Alpha Vantage 精確

---

### 方案二:定期批量導入 (推薦用於初始化)

從公開資料源下載完整股票清單,定期更新

#### 2.1 NASDAQ FTP 伺服器

**資料來源**: `ftp://ftp.nasdaqtrader.com/SymbolDirectory/`

**檔案**:

-   `nasdaqlisted.txt` - NASDAQ 上市股票
-   `otherlisted.txt` - NYSE, AMEX 等其他交易所

**格式**: 使用 `|` 分隔的 CSV 格式

**範例內容**:

```
Symbol|Security Name|Market Category|Test Issue|Financial Status|Round Lot Size|ETF|NextShares
AAPL|Apple Inc. Common Stock|Q|N|N|100|N|N
MSFT|Microsoft Corporation Common Stock|Q|N|N|100|N|N
```

**下載腳本**:

```typescript
// server/src/scripts/downloadNasdaqList.ts

import * as ftp from "basic-ftp";
import * as fs from "fs";
import * as path from "path";

export async function downloadNasdaqList() {
    const client = new ftp.Client();

    try {
        await client.access({
            host: "ftp.nasdaqtrader.com",
            user: "anonymous",
            password: "",
        });

        // 下載 NASDAQ 清單
        await client.downloadTo(path.join(__dirname, "../../data/nasdaqlisted.txt"), "/SymbolDirectory/nasdaqlisted.txt");

        // 下載其他交易所清單
        await client.downloadTo(path.join(__dirname, "../../data/otherlisted.txt"), "/SymbolDirectory/otherlisted.txt");

        console.log("✅ NASDAQ 清單下載完成");
    } catch (error) {
        console.error("❌ 下載失敗:", error);
    } finally {
        client.close();
    }
}

// 解析檔案
export function parseNasdaqFile(filePath: string) {
    const content = fs.readFileSync(filePath, "utf-8");
    const lines = content.split("\n");
    const headers = lines[0].split("|");

    const stocks = [];
    for (let i = 1; i < lines.length - 1; i++) {
        const values = lines[i].split("|");
        if (values.length >= 2) {
            stocks.push({
                symbol: values[0],
                name: values[1],
                market: "US",
                exchange: "NASDAQ",
                type: values[6] === "Y" ? "etf" : "stock",
            });
        }
    }

    return stocks;
}
```

**優點**:

-   ✅ 官方資料,權威可靠
-   ✅ 完整的股票清單
-   ✅ 每日更新
-   ✅ 免費無限制

**缺點**:

-   ⚠️ 僅美股市場
-   ⚠️ 需要定期下載更新

#### 2.2 Alpha Vantage LISTING_STATUS API

**API 端點**: `https://www.alphavantage.co/query?function=LISTING_STATUS`

**功能**:

-   ✅ 獲取所有活躍/下市股票清單
-   ✅ 包含 IPO 日期、下市日期
-   ✅ CSV 格式

**範例請求**:

```
GET https://www.alphavantage.co/query
  ?function=LISTING_STATUS
  &state=active
  &apikey=YOUR_API_KEY
```

**範例回應** (CSV):

```csv
symbol,name,exchange,assetType,ipoDate,delistingDate,status
AAPL,Apple Inc,NASDAQ,Stock,1980-12-12,null,Active
MSFT,Microsoft Corporation,NASDAQ,Stock,1986-03-13,null,Active
```

**實現程式碼**:

```typescript
// server/src/integrations/alpha_vantage/alpha_vantage_listing.ts

export async function getListingStatus(state: "active" | "delisted" = "active"): Promise<any[]> {
    const params = { state };
    const csvData = await makeApiRequest("LISTING_STATUS", params);

    // 解析 CSV
    const lines = csvData.split("\n");
    const headers = lines[0].split(",");

    const stocks = [];
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",");
        if (values.length >= 4) {
            stocks.push({
                symbol: values[0],
                name: values[1],
                exchange: values[2],
                type: values[3].toLowerCase(),
                ipoDate: values[4] !== "null" ? values[4] : null,
                delistingDate: values[5] !== "null" ? values[5] : null,
                status: values[6],
            });
        }
    }

    return stocks;
}
```

#### 2.3 港股/陸股資料源

**港股 (HK)**:

-   **Stock Analysis**: https://stockanalysis.com/list/hkex/
-   **Kaggle Dataset**: "Hongkong Daily Historical Stock Market (2000-2024)"

**陸股 (CN)**:

-   **Kaggle Dataset**: "Chinese stock data (from 2005-2022)"
-   **Nasdaq Data Link**: Core China Fundamentals Data

**下載腳本範例**:

```typescript
// server/src/scripts/downloadHKStocks.ts

import axios from "axios";
import * as cheerio from "cheerio";

export async function scrapeHKStockList() {
    // 從 Stock Analysis 爬取港股清單
    const response = await axios.get("https://stockanalysis.com/list/hkex/");
    const $ = cheerio.load(response.data);

    const stocks = [];
    $("table tbody tr").each((i, row) => {
        const symbol = $(row).find("td:nth-child(1)").text().trim();
        const name = $(row).find("td:nth-child(2)").text().trim();

        stocks.push({
            symbol: symbol + ".HK",
            name: name,
            market: "HK",
            exchange: "HKEX",
            type: "stock",
        });
    });

    return stocks;
}
```

---

### 方案三:混合策略 (最推薦)

結合即時搜尋和批量導入的優點

#### 3.1 架構設計

```mermaid
graph TD
    A[用戶搜尋] --> B{本地資料庫}
    B -->|有結果| C[返回本地結果]
    B -->|無結果| D[外部 API 搜尋]
    D --> E[返回 API 結果]
    E --> F[背景任務:存入資料庫]

    G[定期任務] --> H[批量下載清單]
    H --> I[更新本地資料庫]

    J[管理員手動] --> K[新增/編輯股票]
    K --> I
```

#### 3.2 實施策略

**初始化階段**:

1. 從 NASDAQ FTP 下載美股清單 (~8,000 檔)
2. 從 Kaggle/公開資料下載港股清單 (~2,500 檔)
3. 從 Kaggle/公開資料下載陸股清單 (~5,000 檔)
4. 批量導入到 MongoDB

**運行階段**:

1. 用戶搜尋時優先查詢本地資料庫
2. 本地無結果時調用外部 API (yfinance/Alpha Vantage)
3. 將 API 結果存入資料庫 (背景任務)
4. 每週定期更新股票清單

**程式碼實現**:

```typescript
// server/src/services/stockManagement.ts

import { Stock } from "@/models/Stock";
import { searchSymbols as alphaSearch } from "@/integrations/alpha_vantage/alpha_vantage_search";
import { searchSymbols as yfinanceSearch } from "@/integrations/yfinance/yfinance_search";

export async function searchStocks(query: string, market?: MarketType, limit: number = 20): Promise<StockSearchResult[]> {
    // 1. 本地資料庫搜尋
    const localResults = await Stock.search(query, market, limit);

    if (localResults.length >= 5) {
        // 本地結果足夠,直接返回
        return localResults.map(formatStockResult);
    }

    // 2. 外部 API 搜尋 (補充)
    let externalResults = [];

    try {
        if (market === MarketType.US) {
            // 美股優先使用 Alpha Vantage
            externalResults = await alphaSearch(query);
        } else {
            // 其他市場使用 yfinance
            externalResults = await yfinanceSearch(query);
        }
    } catch (error) {
        console.error("外部 API 搜尋失敗:", error);
    }

    // 3. 合併結果
    const combined = mergeResults(localResults, externalResults);

    // 4. 背景任務:將外部結果存入資料庫
    if (externalResults.length > 0) {
        saveStocksToDatabase(externalResults).catch(console.error);
    }

    return combined;
}

// 背景任務:存入資料庫
async function saveStocksToDatabase(stocks: any[]) {
    for (const stock of stocks) {
        await Stock.findOneAndUpdate(
            { symbol: stock.symbol, market: stock.market },
            {
                ...stock,
                dataSource: "api",
                lastSyncedAt: new Date(),
                syncStatus: "success",
            },
            { upsert: true }
        );
    }
}
```

---

### 方案四:手動管理 (補充方案)

提供管理介面讓管理員手動新增/編輯股票

**使用場景**:

-   新上市股票尚未出現在公開資料中
-   特殊股票需要自定義資訊
-   修正錯誤資料

**實現**:

-   在 Admin 管理介面提供股票 CRUD 功能
-   支援批量 CSV 導入
-   支援手動觸發同步

---

## 推薦實施方案

### 階段一:初始化 (第 1 週)

**目標**: 建立基礎股票資料庫

1. **下載公開資料**

    - NASDAQ FTP (美股)
    - Stock Analysis (港股)
    - Kaggle Dataset (陸股)

2. **批量導入**

    ```bash
    npm run script:init-stocks
    ```

3. **驗證資料**
    - 檢查導入數量
    - 驗證資料格式
    - 測試搜尋功能

**預期結果**: 資料庫包含 ~15,000 檔股票

### 階段二:整合 API (第 2 週)

**目標**: 實現混合搜尋策略

1. **實現 Alpha Vantage SYMBOL_SEARCH**

    - 註冊 API Key
    - 實現搜尋函數
    - 註冊到 vendor routing

2. **實現 yfinance Search**

    - 安裝 yahoo-finance2
    - 實現搜尋函數
    - 測試多市場搜尋

3. **實現混合搜尋邏輯**
    - 本地優先
    - API 備援
    - 背景存儲

### 階段三:定期更新 (第 3 週)

**目標**: 自動化資料同步

1. **實現定期任務**

    ```typescript
    // 每週日凌晨 2 點更新
    cron.schedule("0 2 * * 0", async () => {
        await downloadNasdaqList();
        await updateStockDatabase();
    });
    ```

2. **實現增量更新**

    - 只更新變化的股票
    - 標記下市股票
    - 新增新上市股票

3. **監控與通知**
    - 同步成功/失敗通知
    - 異常資料警報

### 階段四:管理介面 (第 4 週)

**目標**: 提供管理功能

1. **股票管理頁面**

    - 列表、搜尋、篩選
    - 新增、編輯、刪除
    - 批量操作

2. **資料同步控制**
    - 手動觸發同步
    - 查看同步狀態
    - 同步歷史記錄

---

## 資料來源總結

| 來源                         | 市場     | 類型 | 優點         | 缺點   | 推薦用途       |
| ---------------------------- | -------- | ---- | ------------ | ------ | -------------- |
| Alpha Vantage SYMBOL_SEARCH  | US       | API  | 即時、準確   | 有限制 | 美股即時搜尋   |
| Alpha Vantage LISTING_STATUS | US       | API  | 完整清單     | 有限制 | 美股批量導入   |
| yfinance Search              | US/HK/CN | API  | 多市場、免費 | 非官方 | 多市場即時搜尋 |
| NASDAQ FTP                   | US       | FTP  | 官方、完整   | 僅美股 | 美股批量導入   |
| Stock Analysis               | HK       | 網頁 | 免費         | 需爬蟲 | 港股批量導入   |
| Kaggle Datasets              | HK/CN    | CSV  | 歷史資料     | 非即時 | 初始化資料     |

---

## 成本分析

### 免費方案

**使用**:

-   NASDAQ FTP (免費)
-   yfinance (免費)
-   Kaggle Datasets (免費)
-   Alpha Vantage 免費版 (25 requests/day)

**限制**:

-   Alpha Vantage 搜尋受限
-   需要更多依賴本地資料庫

**適用**: 初期開發、小規模使用

### 付費方案

**Alpha Vantage Premium**:

-   $49.99/月 - 120 requests/min
-   $149.99/月 - 600 requests/min
-   $499.99/月 - 1200 requests/min

**適用**: 大規模生產環境

---

## 建議

基於您的需求,我推薦使用 **方案三:混合策略**:

1. **初始化**: 從 NASDAQ FTP + Kaggle 批量導入
2. **搜尋**: 本地資料庫優先 + yfinance 備援
3. **更新**: 每週自動同步 + 手動管理
4. **擴展**: 未來可升級 Alpha Vantage Premium

**優勢**:

-   ✅ 快速響應 (本地資料庫)
-   ✅ 完整覆蓋 (外部 API 補充)
-   ✅ 成本可控 (主要使用免費資源)
-   ✅ 可擴展性 (可升級付費方案)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
