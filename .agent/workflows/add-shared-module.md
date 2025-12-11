---
description: 在 Shared Package 中新增可重用模組的標準流程
---

# Add Shared Module Workflow

## 概述

此 workflow 用於在 shared package 中新增可重用的模組（介面、服務、工具函式等），並在其他 packages 中使用。

---

## 步驟

### 1. 確定模組類型

根據功能決定模組類型：

| 類型          | 目錄          | 用途         | 範例                              |
| ------------- | ------------- | ------------ | --------------------------------- |
| **Interface** | `interfaces/` | 資料結構定義 | `User`, `Product`                 |
| **Service**   | `services/`   | 業務邏輯     | `AuthService`, `ApiClient`        |
| **Util**      | `utils/`      | 純函式工具   | `formatCurrency`, `validateEmail` |
| **Constant**  | `constants/`  | 常數定義     | `API_ENDPOINTS`, `ERROR_CODES`    |
| **Type**      | `types/`      | 類型定義     | `Nullable<T>`, `ApiResponse<T>`   |

### 2. 建立模組檔案

#### 範例一：新增 Interface

建立 `packages/shared/src/interfaces/product.ts`:

```typescript
/**
 * 產品介面定義
 */
export interface Product {
    /** 產品 ID */
    id: string;
    /** 產品名稱 */
    name: string;
    /** 產品價格 */
    price: number;
    /** 產品描述 */
    description?: string;
    /** 庫存數量 */
    stock: number;
    /** 建立時間 */
    createdAt: Date;
    /** 更新時間 */
    updatedAt: Date;
}

/**
 * 產品建立 DTO
 */
export interface CreateProductDto {
    name: string;
    price: number;
    description?: string;
    stock: number;
}

/**
 * 產品更新 DTO
 */
export interface UpdateProductDto {
    name?: string;
    price?: number;
    description?: string;
    stock?: number;
}
```

#### 範例二：新增 Service

建立 `packages/shared/src/services/productService.ts`:

```typescript
import type { Product, CreateProductDto, UpdateProductDto } from "../interfaces/product";
import type { ApiResponse } from "../types/api";

/**
 * 產品服務
 * 負責產品相關的業務邏輯
 */
export class ProductService {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    /**
     * 取得產品列表
     */
    async getProducts(): Promise<ApiResponse<Product[]>> {
        const response = await fetch(`${this.baseUrl}/products`);
        return response.json();
    }

    /**
     * 取得單一產品
     * @param id - 產品 ID
     */
    async getProduct(id: string): Promise<ApiResponse<Product>> {
        const response = await fetch(`${this.baseUrl}/products/${id}`);
        return response.json();
    }

    /**
     * 建立產品
     * @param data - 產品資料
     */
    async createProduct(data: CreateProductDto): Promise<ApiResponse<Product>> {
        const response = await fetch(`${this.baseUrl}/products`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        return response.json();
    }

    /**
     * 更新產品
     * @param id - 產品 ID
     * @param data - 更新資料
     */
    async updateProduct(id: string, data: UpdateProductDto): Promise<ApiResponse<Product>> {
        const response = await fetch(`${this.baseUrl}/products/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        return response.json();
    }

    /**
     * 刪除產品
     * @param id - 產品 ID
     */
    async deleteProduct(id: string): Promise<ApiResponse<void>> {
        const response = await fetch(`${this.baseUrl}/products/${id}`, {
            method: "DELETE",
        });
        return response.json();
    }
}
```

#### 範例三：新增 Util

建立 `packages/shared/src/utils/productHelpers.ts`:

```typescript
import type { Product } from "../interfaces/product";

/**
 * 計算產品總價值（價格 × 庫存）
 * @param product - 產品資料
 * @returns 總價值
 */
export function calculateProductValue(product: Product): number {
    return product.price * product.stock;
}

/**
 * 檢查產品是否缺貨
 * @param product - 產品資料
 * @param threshold - 缺貨門檻（預設: 0）
 * @returns 是否缺貨
 */
export function isOutOfStock(product: Product, threshold = 0): boolean {
    return product.stock <= threshold;
}

/**
 * 格式化產品價格
 * @param product - 產品資料
 * @param currency - 貨幣代碼（預設: TWD）
 * @returns 格式化後的價格字串
 */
export function formatProductPrice(product: Product, currency = "TWD"): string {
    return new Intl.NumberFormat("zh-TW", {
        style: "currency",
        currency,
    }).format(product.price);
}
```

### 3. 更新 index.ts

在對應目錄的 `index.ts` 中 export 新模組：

#### `packages/shared/src/interfaces/index.ts`

```typescript
export * from "./user";
export * from "./product"; // 新增
```

#### `packages/shared/src/services/index.ts`

```typescript
export * from "./authService";
export * from "./productService"; // 新增
```

#### `packages/shared/src/utils/index.ts`

```typescript
export * from "./formatters";
export * from "./validators";
export * from "./productHelpers"; // 新增
```

### 4. 更新 package.json exports（如果需要）

如果新增了新的目錄，更新 `packages/shared/package.json`:

```json
{
    "exports": {
        ".": "./src/index.ts",
        "./interfaces/*": "./src/interfaces/*.ts",
        "./services/*": "./src/services/*.ts",
        "./utils/*": "./src/utils/*.ts",
        "./constants/*": "./src/constants/*.ts", // 如果新增
        "./types/*": "./src/types/*.ts" // 如果新增
    }
}
```

### 5. 驗證 TypeScript

```bash
# 在 shared package 執行 type check
pnpm --filter @pos-system/shared type-check
```

### 6. 在其他 Package 中使用

#### 方式一：從根 export 使用

```typescript
// packages/web/src/views/ProductList.vue
import { ProductService } from "@pos-system/shared";
import type { Product } from "@pos-system/shared";

const productService = new ProductService("http://api.example.com");
const products = ref<Product[]>([]);

onMounted(async () => {
    const response = await productService.getProducts();
    products.value = response.data;
});
```

#### 方式二：從分類 export 使用

```typescript
// packages/web/src/views/ProductDetail.vue
import type { Product } from "@pos-system/shared/interfaces/product";
import { ProductService } from "@pos-system/shared/services/productService";
import { formatProductPrice, isOutOfStock } from "@pos-system/shared/utils/productHelpers";

const product = ref<Product | null>(null);
const productService = new ProductService("http://api.example.com");

const formattedPrice = computed(() => (product.value ? formatProductPrice(product.value) : ""));

const outOfStock = computed(() => (product.value ? isOutOfStock(product.value) : false));
```

### 7. 測試功能

在使用 shared 模組的 package 中測試：

```bash
# 啟動開發模式
pnpm --filter @pos-system/web dev

# 或建置
pnpm --filter @pos-system/web build
```

確認：

-   ✅ TypeScript 類型檢查通過
-   ✅ 模組可以正常 import
-   ✅ 功能運作正常
-   ✅ 熱重載正常（開發模式）

### 8. 檢查變更

**暫停讓使用者檢查**:

-   查看修改的檔案
-   確認程式碼正確
-   測試功能運作

> [!CAUTION] > **禁止自動 Commit**: AI Agent **絕對不得**在未經使用者明確確認的情況下執行 `git commit`。
> 必須先詢問使用者並等待確認後才能執行。

### 9. 準備提交 (需使用者確認)

**準備 commit message** (繁體中文):

```bash
feat: [模組描述]

- [變更項目 1]
- [變更項目 2]
```

**詢問使用者**: "變更檢查完畢，是否要提交?"

-   ✅ 如果使用者確認，執行 `git add` 和 `git commit`
-   ❌ 如果使用者拒絕，說明原因並調整

---

## 最佳實踐

### 1. 完整的類型定義

**必須**為所有 exports 提供完整的 TypeScript 類型：

✅ 正確：

```typescript
export function formatCurrency(amount: number, currency = "TWD"): string {
    // 實作
}
```

❌ 錯誤：

```typescript
export function formatCurrency(amount: any, currency?: any) {
    // ❌ 使用 any
    // 實作
}
```

### 2. JSDoc 註釋

為 public API 提供 JSDoc 註釋：

```typescript
/**
 * 格式化貨幣金額
 * @param amount - 金額數字
 * @param currency - 貨幣代碼（預設: TWD）
 * @returns 格式化後的貨幣字串
 * @example
 * formatCurrency(1000) // "NT$1,000"
 * formatCurrency(1000, 'USD') // "$1,000.00"
 */
export function formatCurrency(amount: number, currency = "TWD"): string {
    // 實作
}
```

### 3. 單一職責

每個模組應該只負責一個明確的功能：

✅ 正確：

```typescript
// productService.ts - 只負責產品相關操作
export class ProductService {}

// userService.ts - 只負責使用者相關操作
export class UserService {}
```

❌ 錯誤：

```typescript
// appService.ts - 職責過多
export class AppService {
    getProducts() {}
    getUsers() {}
    getOrders() {}
}
```

### 4. 避免副作用

Shared 模組應該盡量避免副作用：

✅ 正確：

```typescript
// 純函式，無副作用
export function add(a: number, b: number): number {
    return a + b;
}
```

❌ 錯誤：

```typescript
let count = 0; // ❌ 全域狀態

export function increment() {
    count++; // ❌ 修改全域狀態
    return count;
}
```

---

## 常見問題

### Q: 何時應該建立新的目錄？

A: 當現有目錄無法清楚分類新模組時。例如，如果要新增「hooks」相關的模組，可以建立 `hooks/` 目錄。

### Q: 是否應該 export default？

A: 不建議。使用 named exports 有利於 tree-shaking 和 IDE 自動完成。

### Q: 如何處理循環依賴？

A:

1. 重新設計模組結構，避免循環依賴
2. 將共用的類型提取到獨立的檔案
3. 使用依賴注入

### Q: 修改 shared 後需要重新建置嗎？

A:

-   **開發模式**: 不用，Vite 會自動熱重載
-   **生產建置**: 需要

---

## 相關文檔

-   [Shared Package 設計規範](../standards/core/shared-package.md)
-   [Monorepo 開發規範](../standards/core/monorepo.md)
-   [Setup Monorepo Workflow](./setup-monorepo.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
