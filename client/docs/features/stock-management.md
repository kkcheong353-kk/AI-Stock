# 股票管理介面 (Stock Management Admin Interface)

## 功能概述

股票管理介面提供管理員完整的股票資料庫管理功能,包括查看、新增、編輯、刪除股票,以及批量操作和篩選功能。

## 使用方式

### 訪問管理介面

導航至 `/admin/stocks` 即可進入股票管理頁面。

### 主要功能

#### 1. 股票列表

-   **分頁顯示**: 支援自訂每頁顯示數量 (10/20/50)
-   **搜尋**: 即時搜尋股票代碼或名稱
-   **篩選**:
    -   按市場篩選 (US/HK/CN)
    -   按狀態篩選 (Active/Inactive)

#### 2. 新增股票

點擊「新增股票」按鈕,填寫以下資訊:

-   **代碼 (Symbol)**: 股票代碼 (必填)
-   **名稱 (Name)**: 公司名稱 (必填)
-   **市場 (Market)**: 選擇市場類型
-   **類型 (Type)**: 股票類型 (Equity/ETF)
-   **貨幣 (Currency)**: 交易貨幣
-   **狀態 (Status)**: 啟用/停用

#### 3. 編輯股票

點擊列表中的編輯按鈕,可修改股票資訊。

**注意**: 股票代碼 (Symbol) 建立後無法修改。

#### 4. 刪除股票

點擊刪除按鈕,系統會要求確認後執行刪除。

**警告**: 刪除操作無法復原。

## 前端組件

### StockManagementPage.vue

主要管理頁面,整合列表、搜尋、篩選功能。

```vue
<template>
    <StockManagementPage />
</template>
```

**功能**:

-   股票列表顯示 (DataTable)
-   分頁控制
-   搜尋與篩選
-   CRUD 操作

### StockEditDialog.vue

股票編輯對話框,用於新增和編輯股票。

```vue
<StockEditDialog v-model:visible="dialogVisible" :stock="selectedStock" :loading="loading" @save="handleSave" />
```

**Props**:

-   `visible`: 對話框顯示狀態
-   `stock`: 編輯的股票物件 (null 表示新增)
-   `loading`: 儲存中狀態

**Events**:

-   `save`: 儲存事件,傳遞股票資料

## Composables

### useStockManagement

封裝股票管理 API 呼叫邏輯。

```typescript
import { useStockManagement } from "@/composables/useStockManagement";

const { loading, error, fetchStocks, createStock, updateStock, deleteStock } = useStockManagement();

// 查詢股票列表
const result = await fetchStocks({
    page: 1,
    limit: 20,
    market: "US",
});

// 新增股票
const newStock = await createStock({
    symbol: "TSLA",
    name: "Tesla Inc.",
    market: "US",
});
```

## API 整合

所有 API 呼叫遵循標準回應格式:

```typescript
{
  success: boolean;
  data?: any;
  error?: string;
  message?: string;
}
```

詳見 [API Development Standards](../../.agent/standards/api-development.md)

## 錯誤處理

-   使用 `useErrorHandler` 統一處理錯誤
-   Toast 通知顯示操作結果
-   網路錯誤自動重試機制 (由 `axiosInstance` 處理)

## 權限控制

目前管理介面需要登入即可訪問。

**未來規劃**: 限制為 Admin 角色才能訪問。

## 注意事項

-   刪除股票前請確認該股票未被分析記錄引用
-   修改股票狀態為 Inactive 不會影響歷史分析
-   搜尋功能支援模糊匹配

## 相關文檔

-   [useStockManagement Composable](../architecture/composables.md#usestockmanagement)
-   [Stock Management API](../../server/docs/api/stock-management.md)
-   [Frontend Error Handling](../../.agent/instructions/frontend-error-handling.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
