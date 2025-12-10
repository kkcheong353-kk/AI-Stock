# API Development Standards

## 概述 (Overview)

本文件定義了前端與後端 API 開發的標準規範,確保程式碼的一致性、可維護性與品質。適用於所有使用 Vue 3 + TypeScript (前端) 和 Node.js + Express (後端) 的專案。

---

## 📋 目錄

1. [前端 API 呼叫標準](#前端-api-呼叫標準)
2. [後端 API 開發標準](#後端-api-開發標準)
3. [相關文件](#相關文件)

---

## 前端 API 呼叫標準

### 1. 使用 axiosInstance

**規則**: 所有 API 呼叫必須使用 `@/utils/axiosInstance`,禁止直接使用 `fetch` 或原生 `axios`。

**原因**:

-   統一的錯誤處理 (401 自動登出)
-   自動附加 JWT Token
-   標準化的錯誤格式
-   集中的 Base URL 管理

#### ✅ 正確範例

```typescript
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";

// GET 請求
const response = await axiosInstance.get(API_ENDPOINTS.USER_CONFIG);

// POST 請求
const response = await axiosInstance.post(API_ENDPOINTS.ANALYSIS_START, {
    ticker: "AAPL",
    market: "US",
});

// PUT 請求
const response = await axiosInstance.put(API_ENDPOINTS.USER_CONFIG, data);

// DELETE 請求
const response = await axiosInstance.delete(API_ENDPOINTS.ANALYSIS_DELETE(requestId));
```

#### ❌ 錯誤範例

```typescript
// ❌ 不要直接使用 fetch
const response = await fetch(`${API_BASE_URL}/api/stocks?q=${query}`);

// ❌ 不要直接使用 axios
import axios from "axios";
const response = await axios.get("/api/user-config");
```

---

### 2. 使用 API_ENDPOINTS 常數

**規則**: 所有 API 端點必須定義在 `@/config/api.ts` 的 `API_ENDPOINTS` 中。

#### ✅ 正確範例

```typescript
// client/src/config/api.ts
export const API_ENDPOINTS = {
    ANALYSIS_START: "/api/analysis/start",
    ANALYSIS_STATUS_STREAM: (requestId: string) => `/api/analysis/events/${requestId}`,
    USER_CONFIG: "/api/user-config",
    STOCKS_SEARCH: "/api/stocks",
} as const;

// 使用時
import { API_ENDPOINTS } from "@/config/api";
const response = await axiosInstance.get(API_ENDPOINTS.STOCKS_SEARCH, { params: { q: query } });
```

#### ❌ 錯誤範例

```typescript
// ❌ 不要硬編碼 URL
const response = await axiosInstance.get("/api/stocks");
const response = await axiosInstance.get(`/api/analysis/events/${requestId}`);
```

---

### 3. Composable 模式 (推薦)

**規則**: 對於可重用的 API 邏輯,應封裝成 Composable。

#### 標準 Composable 結構

```typescript
import { ref } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";

export function useResourceName() {
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    async function fetchData(): Promise<DataType> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.get(API_ENDPOINTS.RESOURCE);
            return response.data.data; // 標準 envelope 格式
        } catch (err: any) {
            error.value = err.message;
            throw err; // 必須重新拋出,讓調用者處理
        } finally {
            isLoading.value = false;
        }
    }

    async function updateData(data: Partial<DataType>): Promise<DataType> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.put(API_ENDPOINTS.RESOURCE, data);
            return response.data.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    return {
        isLoading,
        error,
        fetchData,
        updateData,
    };
}
```

#### 實際範例: useStockSearch

```typescript
import { ref } from "vue";
import { useDebounceFn } from "@vueuse/core";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";

export function useStockSearch() {
    const loading = ref(false);
    const error = ref<string | null>(null);
    const results = ref<StockSearchResult[]>([]);

    const searchStocks = async (query: string, market?: string) => {
        if (!query || query.trim().length < 1) {
            results.value = [];
            return;
        }

        loading.value = true;
        error.value = null;

        try {
            const params: any = { q: query };
            if (market) params.market = market;

            const response = await axiosInstance.get(API_ENDPOINTS.STOCKS_SEARCH, { params });

            if (response.data.success) {
                results.value = response.data.data;
            } else {
                throw new Error(response.data.error || "Failed to fetch stock data");
            }
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.message || "Failed to search stocks";
            error.value = errorMessage;
            results.value = [];
        } finally {
            loading.value = false;
        }
    };

    const debouncedSearch = useDebounceFn(searchStocks, 300);

    return {
        loading,
        error,
        results,
        searchStocks: debouncedSearch,
        searchStocksImmediate: searchStocks,
    };
}
```

---

### 4. 處理標準 API Response

**規則**: 後端回傳的標準格式為 `{ success: boolean, data?: any, error?: string, message?: string }`。

```typescript
// 成功回應
const response = await axiosInstance.get(API_ENDPOINTS.USER_CONFIG);
if (response.data.success) {
    const userData = response.data.data; // 資料在 data 欄位
}

// 錯誤處理 (通常由 axiosInstance 攔截器處理)
try {
    const response = await axiosInstance.post(API_ENDPOINTS.ANALYSIS_START, payload);
    return response.data.data;
} catch (err: any) {
    // err.response.data.error 包含後端錯誤訊息
    // err.response.status 包含 HTTP 狀態碼
    throw err;
}
```

---

### 5. 錯誤處理規範

**參考**: [Frontend Error Handling](./../instructions/frontend-error-handling.md)

**核心原則**:

-   Composable/Store **必須拋出錯誤** (`throw err`)
-   Component **必須捕獲錯誤** (`try-catch`)
-   使用 `useErrorHandler` 顯示錯誤

```typescript
// Component 中
import { useErrorHandler } from "@/composables/useErrorHandler";

const { handleError } = useErrorHandler();

const handleSubmit = async () => {
    try {
        await someStore.submitData();
        toast.success("操作成功");
    } catch (err) {
        handleError(err, { defaultTitle: "操作失敗" });
    }
};
```

---

## 後端 API 開發標準

### 1. Controller 層標準

#### 基本結構

```typescript
import { Request, Response } from "express";
import { someService } from "@/services/someService";

export class SomeController {
    /**
     * 描述此端點的功能
     */
    async methodName(req: Request, res: Response) {
        try {
            // 1. 參數驗證
            const { param1, param2 } = req.body;
            if (!param1) {
                return res.status(400).json({
                    success: false,
                    error: "param1 is required",
                });
            }

            // 2. 調用 Service 層
            const result = await someService.doSomething(param1, param2);

            // 3. 回傳標準格式
            res.json({
                success: true,
                message: "Operation successful", // 可選
                data: result,
            });
        } catch (error: any) {
            console.error("Error in methodName:", error);
            res.status(500).json({
                success: false,
                error: error.message,
            });
        }
    }
}

export const someController = new SomeController();
```

#### 實際範例: stockController

```typescript
import { Request, Response } from "express";
import { stockManagementService } from "@/services/stockManagement";

export class StockController {
    async createStock(req: Request, res: Response) {
        try {
            const stockData = req.body;
            const stock = await stockManagementService.createStock(stockData);
            res.status(201).json({
                success: true,
                message: "Stock created successfully",
                data: stock,
            });
        } catch (error: any) {
            console.error("Error creating stock:", error);
            res.status(400).json({
                success: false,
                error: error.message,
            });
        }
    }

    async listStocks(req: Request, res: Response) {
        try {
            const { market, isActive, search, page = 1, limit = 20 } = req.query;

            const filter: any = {};
            if (market) filter.market = market;
            if (isActive !== undefined) filter.isActive = isActive === "true";
            if (search) filter.search = search as string;

            const result = await stockManagementService.listStocks(filter, Number(page), Number(limit));

            res.json({
                success: true,
                data: result,
            });
        } catch (error: any) {
            console.error("Error listing stocks:", error);
            res.status(500).json({
                success: false,
                error: error.message,
            });
        }
    }
}

export const stockController = new StockController();
```

---

### 2. Response 格式標準

**參考**: [API Response Format Standard](./api-response-format.md)

**必須遵循的格式**:

```typescript
// 成功回應
{
    success: true,
    message?: string,  // 可選的操作訊息
    data?: any         // 資料本體
}

// 錯誤回應
{
    success: false,
    error: string      // 錯誤訊息
}
```

---

### 3. Route 定義標準

```typescript
import { Router } from "express";
import { someController } from "@/controllers/someController";
import { authenticate, requireRole } from "@/middlewares/authMiddleware";

const router = Router();

// RESTful 路由設計
router.post("/", authenticate, someController.create); // 創建
router.get("/", someController.list); // 列表
router.get("/:id", someController.getById); // 單個
router.put("/:id", authenticate, someController.update); // 更新
router.delete("/:id", authenticate, someController.delete); // 刪除

export default router;
```

---

### 4. Service 層標準

**職責**: 封裝業務邏輯,與資料庫互動。

```typescript
export class SomeService {
    async create(data: CreateDTO) {
        // 業務邏輯驗證
        if (!this.isValid(data)) {
            throw new Error("Invalid data");
        }

        // 資料庫操作
        const result = await SomeModel.create(data);
        return result;
    }

    async list(filter: FilterDTO, page: number, limit: number) {
        const skip = (page - 1) * limit;
        const items = await SomeModel.find(filter).skip(skip).limit(limit);
        const total = await SomeModel.countDocuments(filter);

        return {
            items,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    private isValid(data: any): boolean {
        // 驗證邏輯
        return true;
    }
}

export const someService = new SomeService();
```

---

## 檢查清單 (Checklist)

### 前端開發

-   [ ] 使用 `axiosInstance` 而非 `fetch` 或原生 `axios`
-   [ ] API 端點定義在 `API_ENDPOINTS`
-   [ ] Composable 包含 `isLoading`, `error` 狀態
-   [ ] Composable 必須 `throw err` 讓調用者處理
-   [ ] Component 使用 `try-catch` 捕獲錯誤
-   [ ] 使用 `useErrorHandler` 顯示錯誤
-   [ ] 正確解析標準 Response 格式 (`response.data.data`)

### 後端開發

-   [ ] Controller 回傳標準 Envelope 格式
-   [ ] 成功回應包含 `success: true`
-   [ ] 錯誤回應包含 `success: false` 和 `error`
-   [ ] HTTP 狀態碼與回應內容一致
-   [ ] 業務邏輯封裝在 Service 層
-   [ ] 適當的錯誤處理與日誌記錄

---

## 相關文件

-   [API Response Format Standard](./api-response-format.md)
-   [Frontend Error Handling](./../instructions/frontend-error-handling.md)
-   [Backend Error Handling](./../instructions/backend-error-handling.md)
-   [Database Schema Design](./database-schema-design.md)

---

## 版本歷史

| 版本 | 日期       | 變更說明                     |
| ---- | ---------- | ---------------------------- |
| 1.0  | 2025-12-09 | 初版發布,整合前後端 API 標準 |
