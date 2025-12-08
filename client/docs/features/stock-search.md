# 前端股票搜尋

## 概述

前端股票搜尋功能提供自動完成的股票搜尋輸入框。

## 核心組件

### StockSearchInput

**位置**: `client/src/components/ui/StockSearchInput.vue`

**功能**:

-   自動完成搜尋
-   支援股票代碼和公司名稱搜尋
-   顯示搜尋結果

### useStockSearch

**位置**: `client/src/composables/useStockSearch.ts`

**方法**:

-   `searchStocks(query)`: 搜尋股票

相關文檔: [股票搜尋 API](../../server/docs/api/stock-search.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
