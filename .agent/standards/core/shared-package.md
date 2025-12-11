---
description: Shared Package 設計規範 - 可重用模組的設計與管理標準
---

# Shared Package 設計規範

## 概述

本文檔定義了 monorepo 中 **shared package** 的設計規範，包括模組設計原則、目錄結構、export 配置、類型定義管理等。

Shared package 是 monorepo 中的核心，負責提供可重用的程式碼、介面定義、工具函式等，供其他 packages 使用。

---

## 🎯 設計原則

### 1. 單一職責原則 (Single Responsibility)

每個模組應該只負責一個明確的功能。

✅ 正確範例：

```typescript
// services/authService.ts - 只負責認證邏輯
export class AuthService {
    login(credentials: LoginCredentials) {}
    logout() {}
    refreshToken() {}
}

// services/userService.ts - 只負責使用者管理
export class UserService {
    getUser(id: string) {}
    updateUser(id: string, data: UserData) {}
}
```

❌ 錯誤範例：

```typescript
// services/appService.ts - 職責過多
export class AppService {
    login() {} // 認證
    getUser() {} // 使用者管理
    saveSettings() {} // 設定管理
    // ...
}
```

### 2. 可重用性 (Reusability)

設計時考慮多個 packages 的使用場景。

✅ 正確範例：

```typescript
// utils/formatters.ts - 通用的格式化工具
export function formatCurrency(amount: number, currency = "TWD"): string {
    return new Intl.NumberFormat("zh-TW", {
        style: "currency",
        currency,
    }).format(amount);
}
```

### 3. 類型安全 (Type Safety)

**所有 exports 必須提供完整的 TypeScript 類型定義**

✅ 正確範例：

```typescript
// interfaces/user.ts
export interface User {
    id: string;
    name: string;
    email: string;
}

// services/userService.ts
import type { User } from "../interfaces/user";

export class UserService {
    async getUser(id: string): Promise<User> {
        // 實作
    }
}
```

### 4. 無副作用 (Side-Effect Free)

Shared package 應該盡量避免副作用（如全域狀態、DOM 操作）。

✅ 正確範例：

```typescript
// utils/calculator.ts - 純函式，無副作用
export function add(a: number, b: number): number {
    return a + b;
}
```

❌ 錯誤範例：

```typescript
// utils/logger.ts - 有副作用
let logCount = 0; // ❌ 全域狀態

export function log(message: string) {
    logCount++; // ❌ 修改全域狀態
    console.log(message);
}
```

### 5. 最小依賴 (Minimal Dependencies)

Shared package 應該盡量減少外部依賴。

**依賴管理原則**:

-   ✅ 使用 `peerDependencies` 讓使用者提供依賴
-   ⚠️ 謹慎使用 `dependencies`
-   ❌ 避免不必要的大型依賴

---

## 📁 目錄結構規範

### 標準結構

```
shared/
├── src/
│   ├── index.ts              # 主要 export 入口
│   ├── interfaces/           # 介面定義
│   │   ├── user.ts
│   │   ├── product.ts
│   │   └── index.ts
│   ├── services/             # 服務邏輯
│   │   ├── authService.ts
│   │   ├── userService.ts
│   │   └── index.ts
│   ├── utils/                # 工具函式
│   │   ├── formatters.ts
│   │   ├── validators.ts
│   │   └── index.ts
│   ├── constants/            # 常數定義
│   │   ├── apiEndpoints.ts
│   │   └── index.ts
│   └── types/                # 類型定義（非介面）
│       ├── common.ts
│       └── index.ts
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### 目錄說明

| 目錄          | 用途                | 範例                              |
| ------------- | ------------------- | --------------------------------- |
| `interfaces/` | 資料結構介面定義    | `User`, `Product`, `Order`        |
| `services/`   | 業務邏輯服務        | `AuthService`, `ApiClient`        |
| `utils/`      | 純函式工具          | `formatCurrency`, `validateEmail` |
| `constants/`  | 常數定義            | `API_ENDPOINTS`, `ERROR_CODES`    |
| `types/`      | TypeScript 類型定義 | `Nullable<T>`, `DeepPartial<T>`   |

### 檔案命名規範

-   使用 **camelCase** 命名檔案
-   檔案名稱應該描述其內容
-   每個目錄提供 `index.ts` 作為 re-export

✅ 正確範例：

```
authService.ts
userService.ts
formatters.ts
validators.ts
```

❌ 錯誤範例：

```
auth-service.ts    // ❌ 不應使用 kebab-case
AuthService.ts     // ❌ 不應使用 PascalCase
auth.ts            // ❌ 名稱過於籠統
```

---

## 📤 Export 配置規範

### package.json Exports

**使用 `exports` 欄位明確定義可用的 export 路徑**

```json
{
    "name": "@pos-system/shared",
    "version": "0.0.0",
    "type": "module",
    "main": "./src/index.ts",
    "exports": {
        ".": "./src/index.ts",
        "./interfaces/*": "./src/interfaces/*.ts",
        "./services/*": "./src/services/*.ts",
        "./utils/*": "./src/utils/*.ts",
        "./constants/*": "./src/constants/*.ts",
        "./types/*": "./src/types/*.ts"
    }
}
```

### Export 路徑設計

**提供多層次的 export 路徑**:

1. **根 export** (`"."`) - 匯出最常用的內容
2. **分類 export** - 按功能分類匯出

✅ 正確範例：

```typescript
// 使用者可以這樣 import
import { AuthService } from "@pos-system/shared"; // 從根 export
import type { User } from "@pos-system/shared/interfaces/user"; // 從分類 export
import { formatCurrency } from "@pos-system/shared/utils/formatters"; // 從分類 export
```

### index.ts Re-export 規範

**每個目錄提供 `index.ts` 統一匯出**

```typescript
// src/index.ts - 主要 export 入口
export * from "./interfaces";
export * from "./services";
export * from "./utils";
export * from "./constants";

// src/interfaces/index.ts
export * from "./user";
export * from "./product";

// src/services/index.ts
export * from "./authService";
export * from "./userService";
```

**Re-export 原則**:

-   ✅ 使用 `export *` 匯出所有內容
-   ✅ 使用 `export { ... }` 選擇性匯出
-   ❌ 避免 `export default`（不利於 tree-shaking）

---

## 🔤 類型定義管理

### Interface vs Type

**使用 `interface` 定義資料結構，使用 `type` 定義類型操作**

✅ 正確範例：

```typescript
// interfaces/user.ts - 使用 interface
export interface User {
    id: string;
    name: string;
    email: string;
}

// types/common.ts - 使用 type
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
```

### 類型匯出規範

**使用 `type` 關鍵字明確匯出類型**

✅ 正確範例：

```typescript
// 匯出類型
import type { User } from "@pos-system/shared/interfaces/user";

// 匯出值
import { AuthService } from "@pos-system/shared/services/authService";
```

### 泛型類型定義

**提供可重用的泛型類型**

```typescript
// types/api.ts
export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
    error?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    pagination: {
        page: number;
        pageSize: number;
        total: number;
    };
}

// 使用範例
import type { ApiResponse, PaginatedResponse } from "@pos-system/shared/types/api";
import type { User } from "@pos-system/shared/interfaces/user";

const response: ApiResponse<User> = await api.getUser(id);
const users: PaginatedResponse<User> = await api.getUsers();
```

---

## 🛠️ 服務設計規範

### Class vs Function

**選擇適合的設計模式**:

| 使用 Class     | 使用 Function  |
| -------------- | -------------- |
| 需要維護狀態   | 無狀態的純函式 |
| 複雜的業務邏輯 | 簡單的工具函式 |
| 需要依賴注入   | 獨立的計算邏輯 |

✅ Class 範例：

```typescript
// services/authService.ts
export class AuthService {
    private token: string | null = null;

    async login(credentials: LoginCredentials): Promise<User> {
        const response = await api.post("/auth/login", credentials);
        this.token = response.data.token;
        return response.data.user;
    }

    async logout(): Promise<void> {
        this.token = null;
        await api.post("/auth/logout");
    }

    getToken(): string | null {
        return this.token;
    }
}
```

✅ Function 範例：

```typescript
// utils/formatters.ts
export function formatCurrency(amount: number, currency = "TWD"): string {
    return new Intl.NumberFormat("zh-TW", {
        style: "currency",
        currency,
    }).format(amount);
}

export function formatDate(date: Date, format = "yyyy-MM-dd"): string {
    // 實作
}
```

### 依賴注入

**對於需要外部依賴的服務，使用建構函式注入**

✅ 正確範例：

```typescript
// services/userService.ts
import type { ApiClient } from "./apiClient";

export class UserService {
    constructor(private apiClient: ApiClient) {}

    async getUser(id: string): Promise<User> {
        return this.apiClient.get(`/users/${id}`);
    }
}
```

---

## 📋 最佳實踐

### 1. 文檔註釋

**為 public API 提供 JSDoc 註釋**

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

### 2. 錯誤處理

**定義統一的錯誤類型**

```typescript
// types/errors.ts
export class AppError extends Error {
    constructor(message: string, public code: string, public statusCode: number = 500) {
        super(message);
        this.name = "AppError";
    }
}

export class ValidationError extends AppError {
    constructor(message: string) {
        super(message, "VALIDATION_ERROR", 400);
        this.name = "ValidationError";
    }
}
```

### 3. 常數管理

**集中管理常數**

```typescript
// constants/apiEndpoints.ts
export const API_ENDPOINTS = {
    AUTH: {
        LOGIN: "/auth/login",
        LOGOUT: "/auth/logout",
        REFRESH: "/auth/refresh",
    },
    USERS: {
        LIST: "/users",
        DETAIL: (id: string) => `/users/${id}`,
        CREATE: "/users",
        UPDATE: (id: string) => `/users/${id}`,
        DELETE: (id: string) => `/users/${id}`,
    },
} as const;
```

### 4. 版本管理

**使用語意化版本 (Semantic Versioning)**

-   `MAJOR`: 不相容的 API 變更
-   `MINOR`: 向下相容的新功能
-   `PATCH`: 向下相容的錯誤修正

在 monorepo 中，shared package 通常使用 `workspace:*`，但仍應維護版本號以追蹤變更。

---

## 🚫 常見錯誤

### 1. 過度耦合

❌ 錯誤範例：

```typescript
// shared 依賴特定 package 的實作
import { WebRouter } from "@pos-system/web"; // ❌ 不應依賴其他 package
```

✅ 正確範例：

```typescript
// shared 只定義介面
export interface Router {
    push(path: string): void;
    replace(path: string): void;
}
```

### 2. 缺少類型定義

❌ 錯誤範例：

```typescript
export function processData(data: any) {
    // ❌ 使用 any
    return data.map((item: any) => item.value); // ❌
}
```

✅ 正確範例：

```typescript
export interface DataItem {
    value: number;
    label: string;
}

export function processData(data: DataItem[]): number[] {
    return data.map((item) => item.value);
}
```

### 3. 全域副作用

❌ 錯誤範例：

```typescript
// shared/src/index.ts
console.log("Shared package loaded"); // ❌ 全域副作用

export const globalState = { count: 0 }; // ❌ 全域狀態
```

---

## 相關文檔

-   [Monorepo 開發規範](./monorepo.md) - Monorepo 整體規範
-   [核心開發規範](./development.md) - 基礎開發原則
-   [Add Shared Module Workflow](../../workflows/add-shared-module.md) - 新增 shared 模組工作流程

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
