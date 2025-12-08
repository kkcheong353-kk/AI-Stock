# 股票管理

## 概述

Trading Agent 的股票管理系統提供股票搜尋和自動完成功能,支援多個市場 (美股、台股、港股) 的股票查詢。系統整合 Alpha Vantage API,提供即時的股票資訊和搜尋建議。

## 核心功能

### 股票搜尋

使用者可以透過股票代碼或公司名稱搜尋股票:

**API 端點**: `GET /api/stock/search?query=AAPL`

**回應範例**:

```json
{
    "success": true,
    "data": [
        {
            "symbol": "AAPL",
            "name": "Apple Inc.",
            "type": "Equity",
            "region": "United States",
            "marketOpen": "09:30",
            "marketClose": "16:00",
            "timezone": "UTC-04",
            "currency": "USD",
            "matchScore": "1.0000"
        }
    ]
}
```

### 自動完成

前端使用 `StockSearchInput` 組件提供自動完成功能,當使用者輸入時即時顯示搜尋建議。

## 資料來源

### Alpha Vantage Integration

系統使用 Alpha Vantage 的 `SYMBOL_SEARCH` API:

```typescript
// server/src/integrations/alpha_vantage/alpha_vantage_stock.ts

export async function searchSymbol(query: string): Promise<any[]> {
    const apiKey = await ApiKeyManager.getKey("alpha_vantage");

    const url = `https://www.alphavantage.co/query?function=SYMBOL_SEARCH&keywords=${encodeURIComponent(query)}&apikey=${apiKey}`;

    const response = await axios.get(url);
    return response.data.bestMatches || [];
}
```

### 快取機制

搜尋結果會快取 24 小時,減少 API 呼叫次數:

```typescript
// server/src/routes/stockSearch.ts

router.get("/search", authenticate, async (req, res) => {
    const { query } = req.query;

    // 檢查快取
    const cacheKey = `stock_search_${query}`;
    const cached = await cache.get(cacheKey);

    if (cached) {
        return res.json({ success: true, data: cached });
    }

    // 呼叫 API
    const results = await searchSymbol(query as string);

    // 快取結果 (24 小時)
    await cache.set(cacheKey, results, 86400);

    res.json({ success: true, data: results });
});
```

## 市場支援

系統支援以下市場:

| 市場 | MarketType | 時區                      | 交易時間      |
| ---- | ---------- | ------------------------- | ------------- |
| 美股 | `US`       | UTC-4 (EDT) / UTC-5 (EST) | 09:30 - 16:00 |
| 台股 | `TW`       | UTC+8                     | 09:00 - 13:30 |
| 港股 | `HK`       | UTC+8                     | 09:30 - 16:00 |

## 前端整合

### StockSearchInput 組件

```vue
<!-- client/src/components/ui/StockSearchInput.vue -->

<template>
    <AutoComplete v-model="selectedStock" :suggestions="suggestions" @complete="searchStocks" placeholder="搜尋股票代碼或名稱" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useStockSearch } from "@/composables/useStockSearch";

const { searchStocks, suggestions } = useStockSearch();
const selectedStock = ref(null);
</script>
```

### useStockSearch Composable

```typescript
// client/src/composables/useStockSearch.ts

export function useStockSearch() {
    const suggestions = ref<StockSearchResult[]>([]);

    const searchStocks = async (event: { query: string }) => {
        if (event.query.length < 1) {
            suggestions.value = [];
            return;
        }

        const response = await api.get(`/stock/search?query=${event.query}`);
        suggestions.value = response.data.data;
    };

    return { searchStocks, suggestions };
}
```

## API 端點

| 端點                | 方法 | 說明     | 認證 |
| ------------------- | ---- | -------- | ---- |
| `/api/stock/search` | GET  | 搜尋股票 | ✅   |

**查詢參數**:

-   `query` (string, required): 搜尋關鍵字 (股票代碼或公司名稱)

詳細 API 文檔請參考 [股票搜尋 API](../api/stock-search.md)

## 相關文檔

-   [股票搜尋 API](../api/stock-search.md) - API 端點詳細說明
-   [Alpha Vantage 整合](../architecture/integrations.md#alpha-vantage) - 資料供應商整合
-   [StockSearchInput 組件](../../client/docs/components/ui-components.md#stocksearchinput) - 前端組件說明
-   [快取系統](./cache-system.md) - 快取機制說明
