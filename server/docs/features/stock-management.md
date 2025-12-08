# 股票管理系統 (Stock Management System)

## 功能概述

股票管理系統提供完整的股票資料管理功能,包括本地資料庫快取、外部 API 整合、以及混合搜尋策略,為分析功能提供高效的股票資料查詢服務。

## 核心功能

### 1. 股票資料管理

-   **CRUD 操作**: 支援股票的新增、查詢、更新、刪除
-   **批量導入**: 透過 seed script 批量導入常用股票
-   **狀態管理**: 追蹤股票啟用狀態、下市狀態

### 2. 混合搜尋策略

系統採用三層搜尋策略:

1. **本地資料庫優先**: 先從 MongoDB 搜尋已快取的股票
2. **Alpha Vantage API**: 若本地無結果,查詢 Alpha Vantage
3. **Yahoo Finance API**: 作為備用資料來源

搜尋結果會自動儲存到本地資料庫,提升後續查詢效率。

### 3. 使用統計

-   **搜尋計數**: 記錄股票被搜尋次數
-   **分析計數**: 記錄股票被分析次數
-   **熱門排序**: 根據使用頻率優化搜尋結果排序

## 後端 API

### 搜尋 API

```http
GET /api/stocks?q=AAPL&market=US
```

**回應**:

```json
{
    "success": true,
    "data": [
        {
            "symbol": "AAPL",
            "name": "Apple Inc.",
            "market": "US",
            "type": "equity",
            "currency": "USD"
        }
    ]
}
```

### 管理 API

詳見 [Stock Management API 文檔](../api/stock-management.md)

## 資料模型

### Stock Schema

```typescript
{
    symbol: string; // 股票代碼 (唯一)
    name: string; // 公司名稱
    market: MarketType; // 市場 (US/HK/CN)
    exchange: string; // 交易所
    currency: string; // 貨幣
    type: string; // 類型 (stock/etf/index)
    isActive: boolean; // 啟用狀態
    searchCount: number; // 搜尋次數
    analysisCount: number; // 分析次數
}
```

詳見 [Data Models 文檔](../architecture/data-models.md#stock-model)

## 配置選項

### 環境變數

| 變數                    | 說明                   | 預設值 |
| ----------------------- | ---------------------- | ------ |
| `ALPHA_VANTAGE_API_KEY` | Alpha Vantage API 金鑰 | -      |

## 使用方式

### 搜尋股票

```typescript
import { searchStocks } from "@/services/stockSearch";

const results = await searchStocks("AAPL", { marketType: "US" });
```

### 管理股票

```typescript
import { stockManagementService } from "@/services/stockManagement";

// 新增股票
const stock = await stockManagementService.createStock({
    symbol: "TSLA",
    name: "Tesla Inc.",
    market: "US",
});

// 查詢股票
const stocks = await stockManagementService.listStocks(
    {
        market: "US",
        isActive: true,
    },
    1,
    20
);
```

## 效能優化

### 資料庫索引

-   `symbol` 欄位建立唯一索引
-   `market + symbol` 複合唯一索引
-   `market + isActive + searchCount` 複合索引 (搜尋優化)
-   `name + nameZh` 全文搜尋索引

### 快取策略

-   外部 API 查詢結果自動快取到本地
-   熱門股票優先顯示 (根據 `searchCount` 排序)

## 注意事項

-   Alpha Vantage API 有每日請求限制 (免費版 500 次/日)
-   股票代碼需標準化 (例如香港股票: `0700.HK`)
-   刪除股票不會影響已存在的分析記錄

## 相關文檔

-   [Stock Management API](../api/stock-management.md)
-   [Data Models](../architecture/data-models.md)
-   [External Integrations](../architecture/external-integrations.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
