# 新增資料供應商

## 概述

本指南說明如何整合新的外部資料供應商。

## 步驟

### 1. 建立整合模組

在 `server/src/integrations/` 建立新資料夾:

```
integrations/
└── new_vendor/
    ├── index.ts
    ├── stock.ts
    ├── news.ts
    └── types.ts
```

### 2. 實作資料取得函式

```typescript
// server/src/integrations/new_vendor/stock.ts

import { getCachedData } from "../common/cache";
import axios from "axios";

export async function getNewVendorStockData(ticker: string, tradingDate: Date, marketContext: MarketContext): Promise<StockData> {
    const cacheKey = buildCacheKey(ticker, tradingDate, marketContext, "stock");

    return await getCachedData(
        cacheKey,
        async () => {
            const apiKey = await ApiKeyManager.getKey("new_vendor");

            const url = `https://api.newvendor.com/stock/${ticker}?date=${tradingDate}&apikey=${apiKey}`;
            const response = await axios.get(url);

            return processStockData(response.data);
        },
        usePhaseForPath
    );
}

function processStockData(rawData: any): StockData {
    // 處理原始資料,轉換為標準格式
    return {
        ticker: rawData.symbol,
        prices: rawData.prices.map((p: any) => ({
            date: new Date(p.date),
            open: p.open,
            high: p.high,
            low: p.low,
            close: p.close,
            volume: p.volume,
        })),
        // ...
    };
}
```

### 3. 註冊 API Key

在 `UserConfig` 中新增 API Key 類別:

```typescript
// server/src/models/UserConfig.ts

apiKeys: {
    llm: ApiKeyConfig[];
    alpha_vantage: ApiKeyConfig[];
    new_vendor: ApiKeyConfig[];  // 新增
}
```

### 4. 更新 ApiKeyManager

```typescript
// server/src/services/config/ApiKeyManager.ts

export class ApiKeyManager {
    static async getKey(
        category: "llm" | "alpha_vantage" | "new_vendor", // 新增
        usage?: "quick" | "deep"
    ): Promise<string> {
        // ...
    }
}
```

### 5. 在分析中使用

```typescript
// server/src/services/analysis/market.ts

import { getNewVendorStockData } from "@/integrations/new_vendor";

export async function analyzeMarket(context: AnalysisContext, step: WorkflowStep): Promise<AnalysisResult> {
    // 使用新資料供應商
    const stockData = await getNewVendorStockData(context.ticker, context.analysisTime, context.market);

    // ...
}
```

## 錯誤處理

實作降級策略:

```typescript
try {
    return await getNewVendorStockData(ticker, date, market);
} catch (error) {
    console.warn("New vendor failed, using fallback");
    return await getAlphaVantageData(ticker, date, market);
}
```

## 測試

1. 新增 API Key 到 UserConfig
2. 執行分析
3. 檢查快取檔案是否正確生成
4. 驗證資料格式

## 相關文檔

-   [外部整合](../architecture/integrations.md)
-   [快取系統](../features/cache-system.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
