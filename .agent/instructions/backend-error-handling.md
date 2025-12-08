---
description: Backend Error Handling Strategy - Express.js & TypeScript
---

# Backend Error Handling Strategy

## 核心原則

**「統一回應格式 + 集中式錯誤處理」** - 所有 API 回應必須遵循統一格式，所有錯誤必須透過集中式錯誤處理中介軟體處理。

## API Response 格式標準

### 1. 成功回應格式

```typescript
// 標準成功回應
{
    success: true,
    message: string,        // 操作描述（如 "Analysis started"）
    data: {                 // 實際資料
        // ... 業務資料
    }
}

// ✅ 正確範例
res.json({
    success: true,
    message: "Analysis started",
    data: {
        requestId: "abc123",
        status: "pending",
        workflow: [...]
    }
});
```

### 2. 錯誤回應格式

```typescript
// 標準錯誤回應
{
    success: false,
    errorCode: string,      // 錯誤代碼（如 "AUTH_INVALID_CREDENTIALS"）
    error: string,          // 用戶友好的錯誤訊息（預設英文）
    details?: any           // 可選：詳細錯誤資訊（僅開發環境）
}

// ✅ 正確範例
res.status(400).json({
    success: false,
    errorCode: "VALIDATION_ERROR",
    error: "Invalid ticker symbol"
});

// 開發環境可包含詳細資訊
res.status(500).json({
    success: false,
    error: "Internal server error",
    details: process.env.NODE_ENV === "development" ? error.stack : undefined
});
```

## 架構層級責任

### 1. Controller 層

**職責**：處理 HTTP 請求/回應，捕獲錯誤並傳遞給錯誤處理中介軟體

**規則**：

-   ✅ 所有 async 函數必須包在 `try-catch` 中
-   ✅ 使用 `next(error)` 將錯誤傳遞給錯誤處理中介軟體
-   ✅ 成功回應使用統一格式
-   ❌ 禁止：直接在 Controller 中處理錯誤回應（應交給中介軟體）

```typescript
// ✅ 正確範例
export const startAnalysis = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1. 驗證輸入
        const { ticker, date, marketType } = req.body;
        if (!ticker || !date) {
            throw new BadRequestError("Ticker and date are required");
        }

        // 2. 執行業務邏輯
        const result = await analysisService.startAnalysis(ticker, date, marketType);

        // 3. 回傳成功回應
        res.json({
            success: true,
            message: "Analysis started",
            data: result
        });
    } catch (error) {
        // 4. 將錯誤傳遞給錯誤處理中介軟體
        next(error);
    }
};

// ❌ 錯誤範例 1：沒有 try-catch
export const startAnalysis = async (req: Request, res: Response) => {
    const result = await analysisService.startAnalysis(...);  // ❌ 未捕獲錯誤
    res.json({ success: true, data: result });
};

// ❌ 錯誤範例 2：直接處理錯誤回應
export const startAnalysis = async (req: Request, res: Response) => {
    try {
        const result = await analysisService.startAnalysis(...);
        res.json({ success: true, data: result });
    } catch (error) {
        // ❌ 不應在 Controller 中直接處理錯誤回應
        res.status(500).json({ success: false, error: error.message });
    }
};
```

### 2. Service 層

**職責**：執行業務邏輯，**拋出有意義的錯誤**

**規則**：

-   ✅ 使用自訂錯誤類別（如 `BadRequestError`, `NotFoundError`）
-   ✅ 錯誤訊息必須清晰且用戶友好
-   ✅ 在適當的地方拋出錯誤，不要吞掉錯誤
-   ❌ 禁止：回傳 `null` 或 `undefined` 表示錯誤

```typescript
// ✅ 正確範例
export async function startAnalysis(ticker: string, date: string, marketType: string) {
    // 驗證輸入
    if (!isValidTicker(ticker)) {
        throw new BadRequestError(`Invalid ticker symbol: ${ticker}`);
    }

    // 查詢資料
    const user = await User.findById(userId);
    if (!user) {
        throw new NotFoundError("User not found");
    }

    // 執行業務邏輯
    const result = await performAnalysis(ticker, date, marketType);
    return result;
}

// ❌ 錯誤範例
export async function startAnalysis(ticker: string, date: string, marketType: string) {
    try {
        const result = await performAnalysis(ticker, date, marketType);
        return result;
    } catch (error) {
        console.error(error);
        return null; // ❌ 不要回傳 null 表示錯誤
    }
}
```

### 3. 自訂錯誤類別

**位置**：`server/src/utils/errors.ts`

```typescript
// 基礎錯誤類別
export class AppError extends Error {
    public statusCode: number;
    public errorCode: string;
    public isOperational: boolean;
    public originalError?: any;

    constructor(message: string, statusCode: number, errorCode?: string, originalError?: any) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode || "INTERNAL_SERVER_ERROR";
        this.isOperational = true;
        this.originalError = originalError;
        Error.captureStackTrace(this, this.constructor);
    }
}

// 具體錯誤類別
export class BadRequestError extends AppError {
    constructor(message: string = "Bad Request", errorCode: string = "BAD_REQUEST", originalError?: any) {
        super(message, 400, errorCode, originalError);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = "Unauthorized", errorCode: string = "UNAUTHORIZED", originalError?: any) {
        super(message, 401, errorCode, originalError);
    }
}

export class ForbiddenError extends AppError {
    constructor(message: string = "Forbidden", errorCode: string = "FORBIDDEN", originalError?: any) {
        super(message, 403, errorCode, originalError);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found", errorCode: string = "NOT_FOUND", originalError?: any) {
        super(message, 404, errorCode, originalError);
    }
}

export class ConflictError extends AppError {
    constructor(message: string = "Conflict", errorCode: string = "CONFLICT", originalError?: any) {
        super(message, 409, errorCode, originalError);
    }
}

export class InternalServerError extends AppError {
    constructor(message: string = "Internal Server Error", errorCode: string = "INTERNAL_SERVER_ERROR", originalError?: any) {
        super(message, 500, errorCode, originalError);
    }
}
```

### 3.1 錯誤鏈 (Error Chaining)

**目的**：在拋出統一的 `AppError` 時，保留原始錯誤資訊（如資料庫錯誤、第三方 API 錯誤），以便在開發環境中進行除錯。

**用法**：將原始錯誤物件作為第二個參數傳入。

```typescript
try {
    await sendEmail(user.email);
} catch (error) {
    // 保留原始錯誤資訊
    throw new InternalServerError("Failed to send email", error);
}
```

**效果**：

-   **生產環境**：只回傳 `error: "Failed to send email"`，隱藏敏感細節。
-   **開發環境**：在 `details` 欄位中顯示原始錯誤物件。

````

### 4. 錯誤處理中介軟體

**位置**：`server/src/middleware/errorHandler.ts`

```typescript
import { Request, Response, NextFunction } from "express";
import { AppError } from "@/utils/errors";

export const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
    // 1. 判斷是否為已知的操作錯誤
    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            success: false,
            errorCode: error.errorCode,
            error: error.message,
            details: process.env.NODE_ENV === "development" && error.originalError ? error.originalError : undefined
        });
    }

    // 2. Mongoose 驗證錯誤
    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            error: "Validation failed",
            details: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }

    // 3. Mongoose Cast 錯誤（無效的 ObjectId）
    if (error.name === "CastError") {
        return res.status(400).json({
            success: false,
            error: "Invalid ID format",
        });
    }

    // 4. MongoDB 重複鍵錯誤
    if ((error as any).code === 11000) {
        return res.status(409).json({
            success: false,
            error: "Duplicate entry",
        });
    }

    // 5. 未預期的錯誤
    console.error("❌ Unexpected Error:", error);
    return res.status(500).json({
        success: false,
        error: "Internal server error",
        details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
};

// 404 處理中介軟體（放在所有路由之後）
export const notFoundHandler = (req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        error: `Route ${req.method} ${req.path} not found`,
    });
};
````

### 5. 在 Express App 中註冊

**位置**：`server/src/app.ts` 或 `server/src/index.ts`

```typescript
import express from "express";
import { errorHandler, notFoundHandler } from "@/middleware/errorHandler";

const app = express();

// ... 其他中介軟體和路由

// 路由定義
app.use("/api/auth", authRoutes);
app.use("/api/analysis", analysisRoutes);

// ⚠️ 重要：404 處理必須在所有路由之後
app.use(notFoundHandler);

// ⚠️ 重要：錯誤處理中介軟體必須在最後
app.use(errorHandler);

export default app;
```

## HTTP Status Code 使用規範

| Status Code | 使用場景               | 錯誤類別              |
| ----------- | ---------------------- | --------------------- |
| 200         | 成功                   | -                     |
| 201         | 資源創建成功           | -                     |
| 400         | 請求參數錯誤           | `BadRequestError`     |
| 401         | 未認證                 | `UnauthorizedError`   |
| 403         | 無權限                 | `ForbiddenError`      |
| 404         | 資源不存在             | `NotFoundError`       |
| 409         | 資源衝突（如重複註冊） | `ConflictError`       |
| 500         | 伺服器內部錯誤         | `InternalServerError` |

## 實作檢查清單

### Controller 檢查

-   [ ] 所有 async 函數是否都包在 `try-catch` 中？
-   [ ] 是否使用 `next(error)` 傳遞錯誤？
-   [ ] 成功回應是否使用統一格式（`success`, `message`, `data`）？
-   [ ] 是否避免在 Controller 中直接處理錯誤回應？

### Service 檢查

-   [ ] 是否使用自訂錯誤類別（而非 `throw new Error()`）？
-   [ ] 錯誤訊息是否清晰且用戶友好？
-   [ ] 是否避免回傳 `null` 或 `undefined` 表示錯誤？

### 錯誤處理中介軟體檢查

-   [ ] 是否已註冊錯誤處理中介軟體（在所有路由之後）？
-   [ ] 是否已註冊 404 處理中介軟體？
-   [ ] 是否正確處理 Mongoose 錯誤（ValidationError, CastError）？
-   [ ] 開發環境是否提供詳細錯誤資訊？

## 常見錯誤模式

### ❌ 錯誤 1：Controller 中直接處理錯誤

```typescript
// ❌ 不要這樣做
export const getUser = async (req: Request, res: Response) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, error: "User not found" });
        }
        res.json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ✅ 應該這樣做
export const getUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            throw new NotFoundError("User not found");
        }
        res.json({ success: true, data: user });
    } catch (error) {
        next(error); // 交給錯誤處理中介軟體
    }
};
```

### ❌ 錯誤 2：Service 層吞掉錯誤

```typescript
// ❌ 不要這樣做
export async function getUserById(userId: string) {
    try {
        const user = await User.findById(userId);
        return user; // 可能回傳 null
    } catch (error) {
        console.error(error);
        return null; // 吞掉錯誤
    }
}

// ✅ 應該這樣做
export async function getUserById(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
        throw new NotFoundError(`User with ID ${userId} not found`);
    }
    return user;
}
```

### ❌ 錯誤 3：不一致的回應格式

```typescript
// ❌ 不要這樣做
res.json({ requestId: "abc123" }); // 缺少 success, message

// ✅ 應該這樣做
res.json({
    success: true,
    message: "Analysis started",
    data: { requestId: "abc123" },
});
```

## 標準範例

```typescript
// Controller (analysisController.ts)
import { Request, Response, NextFunction } from "express";
import { BadRequestError, NotFoundError } from "@/utils/errors";
import * as analysisService from "@/services/analysisService";

export const startAnalysis = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1. 驗證輸入
        const { ticker, date, marketType } = req.body;
        if (!ticker || !date) {
            throw new BadRequestError("Ticker and date are required");
        }

        // 2. 執行業務邏輯
        const result = await analysisService.startAnalysis({
            userId: req.user!.id,
            ticker,
            date,
            marketType,
        });

        // 3. 回傳成功回應
        res.json({
            success: true,
            message: "Analysis started",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

// Service (analysisService.ts)
import { BadRequestError, NotFoundError } from "@/utils/errors";
import { AnalysisRequest } from "@/models/AnalysisRequest";

export async function startAnalysis(params: { userId: string; ticker: string; date: string; marketType: string }) {
    // 驗證用戶
    const user = await User.findById(params.userId);
    if (!user) {
        throw new NotFoundError("User not found");
    }

    // 驗證 ticker
    if (!isValidTicker(params.ticker)) {
        throw new BadRequestError(`Invalid ticker symbol: ${params.ticker}`);
    }

    // 創建分析請求
    const request = await AnalysisRequest.create({
        userId: params.userId,
        ticker: params.ticker,
        tradingDate: new Date(params.date),
        marketType: params.marketType,
        status: "pending",
    });

    return {
        requestId: request.requestId,
        status: request.status,
    };
}
```

## 記住

**Controller 捕獲 → Service 拋出 → 中介軟體統一處理**

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
