---
description: 在新專案中安裝統一錯誤處理功能
---

# 安裝錯誤處理功能 Workflow

此 workflow 用於在新的 Vue 3 專案中安裝統一的錯誤處理功能，提供集中化的錯誤處理邏輯。

---

## 前置條件

確保專案已安裝以下依賴：

-   Vue 3
-   TypeScript
-   vue-router
-   vue-i18n
-   已安裝 `useToast` composable（參考 `/add-ui-components`）

---

## 步驟

### 1. 複製 Composable

從 `.agent/templates` 目錄複製錯誤處理 composable：

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/composables"

# 複製 composable
Copy-Item ".agent/templates/composables/useErrorHandler.ts" "client/src/composables/"
```

### 2. 設定 i18n 錯誤訊息

在 i18n 語言檔案中加入錯誤訊息翻譯：

#### `client/src/i18n/locales/zh-TW.ts`

```typescript
export default {
    errors: {
        // 網路錯誤
        NETWORK_ERROR: "無法連線到伺服器，請確認伺服器是否正在運行",

        // HTTP 狀態碼錯誤
        BAD_REQUEST: "請求參數有誤，請檢查後重試",
        AUTH_ERROR: "您的登入已過期，請重新登入",
        PERMISSION_ERROR: "您沒有權限執行此操作",
        NOT_FOUND_ERROR: "請求的資源不存在",
        CONFLICT_ERROR: "資料已存在或發生衝突",
        VALIDATION_ERROR: "輸入的資料格式不正確",
        RATE_LIMIT_ERROR: "您的請求過於頻繁，請稍後再試",
        SERVER_ERROR: "伺服器發生錯誤，請稍後再試",
        SERVICE_UNAVAILABLE: "伺服器暫時無法處理請求，請稍後再試",

        // 自訂錯誤代碼（根據後端 API 定義）
        USER_NOT_FOUND: "找不到使用者",
        INVALID_CREDENTIALS: "帳號或密碼錯誤",
        EMAIL_ALREADY_EXISTS: "此電子郵件已被註冊",
        // ... 其他自訂錯誤
    },
};
```

#### `client/src/i18n/locales/en-US.ts`

```typescript
export default {
    errors: {
        // Network errors
        NETWORK_ERROR: "Unable to connect to server, please check if server is running",

        // HTTP status code errors
        BAD_REQUEST: "Invalid request parameters, please check and try again",
        AUTH_ERROR: "Your session has expired, please login again",
        PERMISSION_ERROR: "You do not have permission to perform this action",
        NOT_FOUND_ERROR: "The requested resource does not exist",
        CONFLICT_ERROR: "Data already exists or conflict occurred",
        VALIDATION_ERROR: "Invalid data format",
        RATE_LIMIT_ERROR: "Too many requests, please try again later",
        SERVER_ERROR: "Server error occurred, please try again later",
        SERVICE_UNAVAILABLE: "Service temporarily unavailable, please try again later",

        // Custom error codes
        USER_NOT_FOUND: "User not found",
        INVALID_CREDENTIALS: "Invalid username or password",
        EMAIL_ALREADY_EXISTS: "This email is already registered",
        // ... other custom errors
    },
};
```

### 3. 在組件中使用

#### 基本用法

```vue
<script setup lang="ts">
import { useErrorHandler } from "@/composables/useErrorHandler";

const { handleError } = useErrorHandler();

async function loadData() {
    try {
        await fetchData();
    } catch (error) {
        handleError(error, { defaultTitle: "載入失敗" });
    }
}
</script>
```

### 4. 驗證安裝

測試錯誤處理是否正常工作：

```typescript
// 測試網路錯誤
try {
    throw new Error("Network Error");
} catch (error) {
    handleError(error);
}

// 測試 HTTP 錯誤
try {
    const response = await fetch("/api/test");
    if (!response.ok) {
        throw { response: { status: 404, data: { error: "Not found" } } };
    }
} catch (error) {
    handleError(error);
}
```

---

## 功能說明

### 核心功能

-   **統一錯誤處理**：集中處理所有錯誤，避免重複的 try-catch 邏輯
-   **自動分類**：根據 HTTP 狀態碼和錯誤類型自動分類
-   **Toast 通知**：自動顯示使用者友善的錯誤訊息
-   **i18n 支援**：支援多語言錯誤訊息
-   **路由導向**：401 錯誤自動導向登入頁面

### 錯誤分類

| 狀態碼      | 錯誤類型            | 預設訊息     |
| ----------- | ------------------- | ------------ |
| 400         | BAD_REQUEST         | 請求參數有誤 |
| 401         | AUTH_ERROR          | 登入已過期   |
| 403         | PERMISSION_ERROR    | 權限不足     |
| 404         | NOT_FOUND_ERROR     | 資源不存在   |
| 409         | CONFLICT_ERROR      | 資料衝突     |
| 422         | VALIDATION_ERROR    | 驗證失敗     |
| 429         | RATE_LIMIT_ERROR    | 請求過於頻繁 |
| 500         | SERVER_ERROR        | 伺服器錯誤   |
| 502/503/504 | SERVICE_UNAVAILABLE | 服務無法使用 |

---

## 注意事項

> [!IMPORTANT]
>
> -   **依賴 useToast**：必須先安裝 `useToast` composable
> -   **依賴 vue-i18n**：需要正確配置 vue-i18n
> -   **依賴 vue-router**：401 錯誤會自動導向 `/login`

> [!CAUTION]
>
> **Pinia Store 限制**
>
> `useErrorHandler` **無法在 Pinia store actions 中使用**，因為它依賴 `useToast()`、`useRouter()` 和 `useI18n()`，這些需要 Vue setup context。
>
> **正確做法**：
>
> -   **Store 層**：使用簡單錯誤處理（設定 error state、console.error、重新拋出錯誤）
> -   **UI 層**：使用 `useErrorHandler` 顯示友善的錯誤訊息
>
> 詳細說明請參考：[錯誤處理使用規範 - Pinia Store 錯誤處理](../standards/frontend/error-handling.md#pinia-store-錯誤處理)

> [!TIP]
>
> -   **自訂錯誤代碼**：在 i18n 中加入 `errors.YOUR_ERROR_CODE` 即可自動翻譯
> -   **後端整合**：後端 API 應返回 `errorCode` 欄位以支援自訂錯誤訊息

---

## 相關文檔

-   [錯誤處理使用規範](../standards/frontend/error-handling.md)
-   [安裝 UI 組件 Workflow](./add-ui-components.md)
-   [Vue I18n 文檔](https://vue-i18n.intlify.dev/)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
