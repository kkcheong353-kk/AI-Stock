# StockEditDialog 組件

## 概述

`StockEditDialog` 是一個可重用的對話框組件,用於新增和編輯股票資訊。它支援表單驗證、狀態管理和雙向綁定。

## 使用方式

### 基本用法

```vue
<template>
    <StockEditDialog v-model:visible="dialogVisible" :stock="selectedStock" :loading="actionLoading" @save="handleSave" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import StockEditDialog from "@/components/admin/StockEditDialog.vue";
import type { Stock } from "@/types/stock";

const dialogVisible = ref(false);
const selectedStock = ref<Stock | null>(null);
const actionLoading = ref(false);

function handleSave(stockData: Partial<Stock>) {
    console.log("Saving stock:", stockData);
}
</script>
```

## Props

| Prop      | 類型            | 必填 | 預設值  | 說明                               |
| --------- | --------------- | ---- | ------- | ---------------------------------- |
| `visible` | `boolean`       | 是   | -       | 對話框顯示狀態                     |
| `stock`   | `Stock \| null` | 否   | `null`  | 編輯的股票物件,`null` 表示新增模式 |
| `loading` | `boolean`       | 否   | `false` | 儲存中狀態                         |

## Events

| 事件             | 參數                    | 說明               |
| ---------------- | ----------------------- | ------------------ |
| `update:visible` | `value: boolean`        | 對話框顯示狀態變更 |
| `save`           | `stock: Partial<Stock>` | 儲存按鈕點擊事件   |

## 表單欄位

### 代碼 (Symbol)

-   **類型**: 文字輸入
-   **必填**: 是
-   **說明**: 股票代碼,編輯模式下禁用

### 名稱 (Name)

-   **類型**: 文字輸入
-   **必填**: 是
-   **說明**: 公司名稱

### 市場 (Market)

-   **類型**: 下拉選單
-   **選項**:
    -   US (美國)
    -   HK (香港)
    -   CN (中國)
-   **預設值**: US

### 類型 (Type)

-   **類型**: 下拉選單
-   **選項**:
    -   Equity (股票)
    -   ETF (指數股票型基金)
-   **預設值**: equity

### 貨幣 (Currency)

-   **類型**: 文字輸入
-   **預設值**: USD

### 狀態 (Status)

-   **類型**: 切換開關 (ToggleSwitch)
-   **預設值**: Active

## 行為

### 新增模式

當 `stock` prop 為 `null` 時:

-   對話框標題顯示「新增股票」
-   所有欄位可編輯
-   表單使用預設值

### 編輯模式

當 `stock` prop 有值時:

-   對話框標題顯示「編輯股票」
-   代碼欄位禁用
-   表單填入現有股票資料

### 響應式更新

組件使用 `watch` 監聽 `stock` prop 變化,自動更新表單內容。

## 範例

### 新增股票

```typescript
function openCreateDialog() {
    selectedStock.value = null;
    dialogVisible.value = true;
}
```

### 編輯股票

```typescript
function editStock(stock: Stock) {
    selectedStock.value = stock;
    dialogVisible.value = true;
}
```

### 處理儲存

```typescript
async function handleSave(stockData: Partial<Stock>) {
    actionLoading.value = true;
    try {
        if (selectedStock.value) {
            // 更新現有股票
            await updateStock(selectedStock.value._id, stockData);
        } else {
            // 新增股票
            await createStock(stockData);
        }
        dialogVisible.value = false;
    } catch (error) {
        console.error("Save failed:", error);
    } finally {
        actionLoading.value = false;
    }
}
```

## 依賴組件

-   `Dialog` (PrimeVue)
-   `InputText` (PrimeVue)
-   `Select` (PrimeVue)
-   `ToggleSwitch` (PrimeVue)
-   `Button` (PrimeVue)

## 相關文檔

-   [Stock Management Feature](../features/stock-management.md)
-   [useStockManagement Composable](../architecture/composables.md#usestockmanagement)
-   [Stock Type Definition](../../types/stock.ts)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
