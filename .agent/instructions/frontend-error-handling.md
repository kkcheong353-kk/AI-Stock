---
description: Frontend Error Handling Strategy - Unified Try-Catch Pattern
---

# Frontend Error Handling Strategy

## 核心原則

**「明確處理 (Explicit Handling)」** - 所有非同步操作都必須使用 `try-catch` 明確捕獲錯誤，並透過統一的 `useErrorHandler` 顯示給使用者。

## 架構層級責任

### 1. Composable 層 (`useErrorHandler`)

**職責**：提供統一的錯誤分類、翻譯與顯示邏輯

```typescript
const { handleError } = useErrorHandler();

try {
    await someAsyncOperation();
} catch (err) {
    // 自動處理錯誤代碼翻譯與顯示
    handleError(err, { defaultTitle: "操作失敗" });
}
```

### 2. 錯誤訊息翻譯 (vue-i18n)

**職責**：使用 vue-i18n 管理錯誤代碼與多語言翻譯，建議採用巢狀結構分類。

**檔案位置**：

-   `client/src/locales/zh-TW.ts`：繁體中文翻譯
-   `client/src/locales/en.ts`：英文翻譯
-   `client/src/locales/index.ts`：i18n 配置

```typescript
// client/src/locales/zh-TW.ts
export default {
    errors: {
        AUTH_INVALID_CREDENTIALS: "帳號或密碼錯誤",
        VALIDATION_ERROR: "資料格式錯誤",
        // ...
    },
    // 未來可擴展其他區域
    // nav: { ... },
    // buttons: { ... }
};
```

**新增錯誤翻譯**：

1. 在 `client/src/locales/zh-TW.ts` 的 `errors` 物件中加入新的錯誤代碼翻譯
2. 在 `client/src/locales/en.ts` 的 `errors` 物件中加入對應的英文翻譯
3. `useErrorHandler` 會自動查找 `errors.{errorCode}` 的翻譯

### 2. Store 層 (Pinia)

**職責**：執行業務邏輯，**必須拋出錯誤**讓調用者處理

**規則**：

-   ✅ 在 `catch` 區塊中使用 `throw err` 重新拋出錯誤
-   ✅ 可選：設定內部 `error.value` 供 UI 顯示
-   ❌ 禁止：只回傳 `false` 來表示失敗
-   ❌ 禁止：吞掉錯誤不拋出

```typescript
// ✅ 正確範例
async function login(credentials: LoginCredentials) {
    try {
        const response = await axiosInstance.post(API_ENDPOINTS.AUTH_LOGIN, credentials);
        if (response.data.success) {
            // 處理成功邏輯
            return true;
        } else {
            throw new Error(response.data.error || "Login failed");
        }
    } catch (err: any) {
        error.value = err.message; // 可選：設定內部狀態
        throw err; // 必須：重新拋出
    }
}

// ❌ 錯誤範例
async function login(credentials: LoginCredentials) {
    try {
        // ...
    } catch (err) {
        error.value = err.message;
        return false; // ❌ 不要這樣做！
    }
}
```

### 3. View 層 (Vue Components)

**職責**：使用 `try-catch` 明確處理錯誤，調用 `handleError` 顯示通知

**規則**：

-   ✅ 所有非同步操作必須包在 `try-catch` 中
-   ✅ 使用 `handleError` 顯示錯誤
-   ✅ 成功邏輯只在 `try` 區塊中執行
-   ❌ 禁止：使用 `watch(error)` 被動監聽 Store 錯誤
-   ❌ 禁止：空的 `catch` 區塊

```typescript
// ✅ 正確範例
const handleLogin = async () => {
    try {
        await authStore.login(credentials);
        toast.success("登入成功", "歡迎回來");
        router.push("/dashboard"); // 只在成功時執行
    } catch (err) {
        handleError(err, { defaultTitle: "登入失敗" });
    }
};

// ❌ 錯誤範例 1：沒有 try-catch
const handleLogin = async () => {
    await authStore.login(credentials); // ❌ 錯誤未被捕獲
    router.push("/dashboard"); // 即使失敗也會執行！
};

// ❌ 錯誤範例 2：被動監聽錯誤
watch(authStore.error, (err) => {
    // ❌ 不要這樣做
    if (err) {
        toast.error(err);
    }
});
```

### 4. Axios 攔截器

**職責**：標準化錯誤格式，處理全域性錯誤（如 401），**不直接顯示 Toast**

**規則**：

-   ✅ 標準化錯誤物件（添加 `isNetworkError`, `statusCode` 等）
-   ✅ 處理全域性錯誤（401 自動登出、重定向）
-   ✅ 記錄錯誤到 console
-   ❌ 禁止：在攔截器中直接顯示 Toast

## 錯誤代碼 (Error Code) 與多語言支援

### 機制說明

1.  **後端回傳**：API 錯誤回應包含 `errorCode` (如 `AUTH_INVALID_CREDENTIALS`)。
2.  **前端翻譯**：`useErrorHandler` 根據 `errorCode` 查找 `i18n/errorMessages.ts` 中的翻譯。
3.  **Fallback**：若無對應翻譯，則顯示後端回傳的 `error` 訊息 (英文)。

### 新增錯誤代碼流程

1.  在後端 `server/src/utils/errors.ts` 或 Controller 中定義新的 Error Code。
2.  在前端 `client/src/locales/zh-TW.ts` 的 `errors` 區塊中加入對應的中文翻譯。
3.  在前端 `client/src/locales/en.ts` 的 `errors` 區塊中加入對應的英文翻譯。

```typescript
// client/src/locales/zh-TW.ts
export default {
    errors: {
        // ...
        NEW_ERROR_CODE: "新的錯誤訊息中文翻譯",
    },
};
```

## 實作檢查清單

### 新增 Store Action 時

-   [ ] 是否在 `catch` 區塊中**拋出錯誤** (`throw err`)?
-   [ ] 是否避免只回傳 `false` 來表示失敗?
-   [ ] 錯誤訊息是否清晰且有意義?

### 新增 Component 功能時

-   [ ] 所有非同步操作是否都包在 `try-catch` 中?
-   [ ] 是否使用 `handleError` 來顯示錯誤?
-   [ ] 成功邏輯是否只在 `try` 區塊中執行?
-   [ ] 是否避免使用 `watch(error)` 被動監聽錯誤?
-   [ ] `catch` 區塊是否有實際的錯誤處理（不是空的）?

## 常見錯誤模式

### ❌ 錯誤 1：成功邏輯在錯誤後仍執行

```typescript
// 問題：即使 submit 失敗，仍會跳轉頁面
async function handleSubmit() {
    const success = await store.submit();
    if (success) {
        toast.success("成功");
    }
    router.push("/next-page"); // 🐛 總是執行！
}
```

### ❌ 錯誤 2：重複的錯誤通知

```typescript
// Store 和 Component 都顯示 Toast
// Store:
catch (err) {
  toast.error('失敗')  // ❌
  throw err
}
// Component:
catch (err) {
  handleError(err)  // ❌ 重複通知
}
```

### ❌ 錯誤 3：空的 Catch 區塊

```typescript
try {
    await someOperation();
} catch (err) {
    // ❌ 空的 catch - 錯誤被靜默吞掉
}
```

## 標準範例

```typescript
// Store (authStore.ts)
async function login(credentials: LoginCredentials) {
    isLoading.value = true;
    error.value = null;
    try {
        const response = await axiosInstance.post(API_ENDPOINTS.AUTH_LOGIN, credentials);
        if (response.data.success && response.data.data?.token) {
            token.value = response.data.data.token;
            user.value = response.data.data.user;
            localStorage.setItem("authToken", response.data.data.token);
            return true;
        } else {
            const errorMessage = response.data.error || "Login failed";
            error.value = errorMessage;
            throw new Error(errorMessage);
        }
    } catch (err: any) {
        const errorMessage = err.response?.data?.error || "Login failed";
        error.value = errorMessage;
        throw err; // 必須重新拋出
    } finally {
        isLoading.value = false;
    }
}

// Component (LoginPage.vue)
import { useErrorHandler } from "@/composables/useErrorHandler";

const { handleError } = useErrorHandler();

const handleLogin = async () => {
    try {
        await authStore.login(credentials);
        toast.success("Welcome back!", "Successfully logged in");
        router.push("/analysis");
    } catch (err) {
        handleError(err, { defaultTitle: "Login Failed" });
    }
};
```

## 記住

**Store 拋出，Component 捕獲，`handleError` 顯示。**

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
