# 外部整合

## 概述

Trading Agent 整合多個外部資料供應商,提供股票資料、技術指標、基本面資料和新聞資訊。系統採用快取優先策略,減少 API 呼叫次數和成本。

## 資料供應商

### Alpha Vantage

**用途**: 股票資料、技術指標、股票搜尋

**API 類型**: RESTful API

**整合模組**: `integrations/alpha_vantage/`

**主要功能**:

-   股票搜尋 (SYMBOL_SEARCH)
-   股票歷史資料 (TIME_SERIES_DAILY)
-   技術指標 (RSI, MACD, BBANDS, ATR, etc.)
-   基本面資料 (OVERVIEW, INCOME_STATEMENT, BALANCE_SHEET)
-   新聞資料 (NEWS_SENTIMENT)

**快取策略**: 24 小時快取

**範例**:

```typescript
// server/src/integrations/alpha_vantage/alpha_vantage_stock.ts

export async function getStockData(ticker: string, tradingDate: Date, marketType: MarketType): Promise<StockData> {
    const apiKey = await ApiKeyManager.getKey("alpha_vantage");

    const cacheKey = {
        marketType,
        ticker,
        tradingDateStr: format(tradingDate, "yyyy-MM-dd"),
        dataType: "stock",
    };

    return await getCachedData(cacheKey, async () => {
        const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${ticker}&apikey=${apiKey}`;
        const response = await axios.get(url);
        return processStockData(response.data);
    });
}
```

### yfinance

**用途**: 股票歷史資料、技術指標

**API 類型**: Python 套件 (透過 HTTP 包裝)

**整合模組**: `integrations/yfinance/`

**主要功能**:

-   股票歷史資料
-   技術指標 (RSI, MACD, BBANDS, ATR)
-   基本面資料

**快取策略**: Phase-based 快取

**範例**:

```typescript
// server/src/integrations/yfinance/yfinance_stock.ts

export async function getYFinanceStockData(ticker: string, tradingDate: Date, marketContext: MarketContext): Promise<StockData> {
    const cacheKey = buildCacheKey(ticker, tradingDate, marketContext, "stock");

    return await getCachedData(
        cacheKey,
        async () => {
            // 呼叫 yfinance API
            const data = await fetchYFinanceData(ticker, tradingDate);
            return processStockData(data);
        },
        usePhaseForPath
    );
}
```

### AAStocks

**用途**: 港股基本面資料

**API 類型**: 網頁爬蟲 (Puppeteer)

**整合模組**: `integrations/aastocks/`

**主要功能**:

-   港股基本面資料 (市盈率、市淨率、股息率等)
-   財務報表

**快取策略**: Phase-based 快取

**範例**:

```typescript
// server/src/integrations/aastocks/aastocks_fundamentals.ts

export async function getAAStocksFundamentals(ticker: string, tradingDate: Date, marketContext: MarketContext): Promise<FundamentalsData> {
    const cacheKey = buildCacheKey(ticker, tradingDate, marketContext, "fundamentals");

    return await getCachedData(
        cacheKey,
        async () => {
            const browser = await puppeteer.launch({ headless: true });
            const page = await browser.newPage();

            await page.goto(`https://www.aastocks.com/tc/stocks/quote/detail-quote.aspx?symbol=${ticker}`);

            const data = await page.evaluate(() => {
                // 爬取網頁資料
                return extractFundamentalsData();
            });

            await browser.close();
            return data;
        },
        usePhaseForPath
    );
}
```

### Google News

**用途**: 股票相關新聞

**API 類型**: Google News RSS

**整合模組**: `integrations/google/`

**主要功能**:

-   股票相關新聞搜尋
-   新聞情緒分析

**快取策略**: Phase-based 快取

**範例**:

```typescript
// server/src/integrations/google/google_news.ts

export async function getGoogleNews(ticker: string, tradingDate: Date, marketContext: MarketContext): Promise<NewsData[]> {
    const cacheKey = buildCacheKey(ticker, tradingDate, marketContext, "news");

    return await getCachedData(
        cacheKey,
        async () => {
            const url = `https://news.google.com/rss/search?q=${ticker}`;
            const response = await axios.get(url);
            return parseNewsRSS(response.data);
        },
        usePhaseForPath
    );
}
```

## 快取機制

### 檔案系統快取

所有外部 API 回應都會快取到檔案系統:

```
cache/
├── US/
│   ├── AAPL/
│   │   ├── 2024-01-15/
│   │   │   ├── pre_market/
│   │   │   │   ├── stock.json
│   │   │   │   ├── news.json
│   │   │   │   └── fundamentals.json
│   │   │   └── regular/
│   │   │       └── ...
```

### 快取工具函式

```typescript
// server/src/integrations/common/cache.ts

export async function getCachedData<T>(cacheKey: CacheKey, fetchFn: () => Promise<T>, usePhaseForPath: boolean = true): Promise<T> {
    const cachePath = buildCachePath(cacheKey, usePhaseForPath);

    // 檢查快取
    if (fs.existsSync(cachePath)) {
        return JSON.parse(fs.readFileSync(cachePath, "utf-8"));
    }

    // 呼叫 API
    const data = await fetchFn();

    // 儲存快取
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(data, null, 2));

    return data;
}
```

## API Key 管理

### 取得 API Key

```typescript
// server/src/services/config/ApiKeyManager.ts

export class ApiKeyManager {
    static async getKey(category: "llm" | "alpha_vantage", usage?: "quick" | "deep"): Promise<string> {
        // 從 UserConfig 或環境變數取得 API Key
        const userConfig = await UserConfig.findOne({ userId });

        if (userConfig?.apiKeys[category]?.length > 0) {
            // 使用使用者的 API Key
            const activeKeys = userConfig.apiKeys[category].filter((k) => k.isActive);
            return selectBestKey(activeKeys);
        }

        // 使用環境變數的 API Key
        return process.env[`${category.toUpperCase()}_API_KEY`];
    }
}
```

### Key 輪替

當 API Key 失敗時,系統會自動切換到下一個可用的 Key:

```typescript
await ApiKeyManager.reportInvalidKey("llm", keyId);
const newKey = await ApiKeyManager.getKey("llm", "quick");
```

## 資料處理

### 符號轉換

不同市場的股票代碼格式不同,系統會自動轉換:

```typescript
// server/src/integrations/common/symbolUtils.ts

export function convertSymbol(ticker: string, marketType: MarketType, targetFormat: "alpha_vantage" | "yfinance" | "aastocks"): string {
    if (marketType === "TW") {
        // 台股: 2330 -> 2330.TW (yfinance)
        if (targetFormat === "yfinance") {
            return `${ticker}.TW`;
        }
    }

    if (marketType === "HK") {
        // 港股: 0700 -> 0700.HK (yfinance)
        if (targetFormat === "yfinance") {
            return `${ticker}.HK`;
        }
        // 港股: 0700 -> 00700 (AAStocks)
        if (targetFormat === "aastocks") {
            return ticker.padStart(5, "0");
        }
    }

    return ticker;
}
```

## 錯誤處理

### API 失敗重試

```typescript
const MAX_RETRIES = 3;
let retryCount = 0;

while (retryCount < MAX_RETRIES) {
    try {
        return await fetchData();
    } catch (error) {
        retryCount++;
        if (retryCount >= MAX_RETRIES) {
            throw error;
        }
        await sleep(1000 * retryCount); // 指數退避
    }
}
```

### 降級策略

當主要資料來源失敗時,使用備用來源:

```typescript
try {
    return await getAlphaVantageData(ticker);
} catch (error) {
    console.warn("Alpha Vantage failed, using yfinance");
    return await getYFinanceData(ticker);
}
```

## 相關文檔

-   [快取系統](../features/cache-system.md) - 快取機制詳細說明
-   [配置系統](../features/config-system.md) - API Key 管理
-   [後端架構概覽](./overview.md) - 整體架構說明

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
