# 錯誤處理使用規範

本文檔說明如何正確使用專案中的統一錯誤處理功能（`useErrorHandler`）。

---

## 概述

`useErrorHandler` 提供了集中化的錯誤處理邏輯，包括：

-   自動錯誤分類（根據 HTTP 狀態碼）
-   Toast 通知顯示
-   i18n 多語言支援
-   自動路由導向（401 錯誤）

---

## 基本使用

### 匯入和初始化

```typescript
import { useErrorHandler } from "@/composables/useErrorHandler";

const { handleError } = useErrorHandler();
```

### 基本錯誤處理

```typescript
async function loadData() {
    try {
        const data = await fetchData();
        return data;
    } catch (error) {
        handleError(error, { defaultTitle: "載入失敗" });
    }
}
```

### 自訂選項

```typescript
handleError(error, {
    defaultTitle: "操作失敗", // 預設錯誤標題
    showToast: true, // 是否顯示 Toast（預設 true）
    logToConsole: false, // 是否記錄到 Console（預設 false）
});
```

---

## 最佳實踐

### ✅ 正確範例

#### 1. CRUD 操作

```typescript
// 新增
async function handleCreate(data: FormData) {
    try {
        await createItem(data);
        toast.success("新增成功");
    } catch (error) {
        handleError(error, { defaultTitle: "新增失敗" });
    }
}

// 刪除
async function handleDelete(id: string) {
    try {
        await deleteItem(id);
        toast.success("刪除成功");
    } catch (error) {
        handleError(error, { defaultTitle: "刪除失敗" });
    }
}
```

#### 2. 表單提交

```typescript
async function handleSubmit() {
    try {
        await submitForm(formData.value);
        toast.success("提交成功");
        router.push("/success");
    } catch (error) {
        handleError(error, { defaultTitle: "提交失敗" });
    }
}
```

#### 3. 頁面載入

```typescript
onMounted(async () => {
    try {
        const data = await fetchData();
        items.value = data;
    } catch (error) {
        handleError(error, { defaultTitle: "載入失敗" });
    }
});
```

### ❌ 錯誤範例

```typescript
// ❌ 不要手動顯示 Toast
try {
    await fetchData();
} catch (error) {
    toast.error("載入失敗", error.message); // 應該使用 handleError
}

// ❌ 不要忽略錯誤
try {
    await fetchData();
} catch (error) {
    console.log(error); // 應該使用 handleError
}

// ❌ 不要重複處理
try {
    await fetchData();
} catch (error) {
    handleError(error);
    toast.error("失敗"); // 重複顯示
}
```

---

## i18n 整合

### 設定錯誤訊息

在 `i18n/locales/zh-TW.ts` 中加入：

```typescript
export default {
    errors: {
        NETWORK_ERROR: "無法連線到伺服器",
        USER_NOT_FOUND: "找不到使用者",
        INVALID_CREDENTIALS: "帳號或密碼錯誤",
        EMAIL_ALREADY_EXISTS: "此電子郵件已被註冊",
    },
};
```

### 後端 API 回應格式

後端應返回以下格式：

```json
{
    "success": false,
    "errorCode": "USER_NOT_FOUND",
    "error": "User not found",
    "details": {}
}
```

`useErrorHandler` 會自動：

1. 檢查 `errorCode`
2. 在 i18n 中查找 `errors.USER_NOT_FOUND`
3. 如果找到翻譯，使用翻譯後的訊息
4. 如果沒有，使用 `error` 欄位的訊息

---

## 錯誤類型

### 網路錯誤

```typescript
// 自動識別網路錯誤
// 顯示：「無法連線到伺服器」
```

### HTTP 狀態碼錯誤

| 狀態碼 | 類型             | 預設訊息     | 行為                    |
| ------ | ---------------- | ------------ | ----------------------- |
| 400    | BAD_REQUEST      | 請求參數有誤 | 顯示 Toast              |
| 401    | AUTH_ERROR       | 登入已過期   | 顯示 Toast + 導向登入頁 |
| 403    | PERMISSION_ERROR | 權限不足     | 顯示 Toast              |
| 404    | NOT_FOUND_ERROR  | 資源不存在   | 顯示 Toast              |
| 422    | VALIDATION_ERROR | 驗證失敗     | 顯示 Toast              |
| 500    | SERVER_ERROR     | 伺服器錯誤   | 顯示 Toast              |

---

## 常見場景

### 登入錯誤處理

```typescript
async function handleLogin() {
    try {
        await login(credentials.value);
        router.push("/dashboard");
    } catch (error) {
        // 會自動顯示「帳號或密碼錯誤」（如果後端返回 INVALID_CREDENTIALS）
        handleError(error, { defaultTitle: "登入失敗" });
    }
}
```

### 檔案上傳錯誤

```typescript
async function handleUpload(file: File) {
    try {
        await uploadFile(file);
        toast.success("上傳成功");
    } catch (error) {
        // 會根據錯誤類型顯示不同訊息
        handleError(error, { defaultTitle: "上傳失敗" });
    }
}
```

### 批次操作錯誤

```typescript
async function handleBatchDelete(ids: string[]) {
    const errors = [];

    for (const id of ids) {
        try {
            await deleteItem(id);
        } catch (error) {
            errors.push(error);
        }
    }

    if (errors.length > 0) {
        handleError(errors[0], {
            defaultTitle: `刪除失敗 (${errors.length}/${ids.length})`,
        });
    } else {
        toast.success("全部刪除成功");
    }
}
```

---

## 進階用法

### 取得錯誤資訊

```typescript
const errorInfo = handleError(error, {
    defaultTitle: "操作失敗",
    showToast: false, // 不顯示 Toast
});

console.log(errorInfo.type); // 錯誤類型
console.log(errorInfo.statusCode); // HTTP 狀態碼
console.log(errorInfo.displayMessage); // 顯示訊息
```

### 條件性處理

```typescript
try {
    await fetchData();
} catch (error) {
    const errorInfo = handleError(error, { showToast: false });

    if (errorInfo.statusCode === 404) {
        // 特殊處理 404
        router.push("/not-found");
    } else {
        // 其他錯誤顯示 Toast
        toast.error(errorInfo.displayMessage);
    }
}
```

---

## 注意事項

> [!WARNING]
>
> -   **不要重複處理**：使用 `handleError` 後不要再手動顯示 Toast
> -   **401 自動導向**：401 錯誤會自動導向 `/login`，確保該路由存在
> -   **i18n 必須配置**：錯誤訊息翻譯依賴 vue-i18n

> [!TIP]
>
> -   **自訂錯誤代碼**：在 i18n 中加入 `errors.YOUR_CODE` 即可自動翻譯
> -   **後端協作**：與後端約定好 `errorCode` 命名規範
> -   **記錄到 Console**：開發時可設定 `logToConsole: true` 方便除錯

---

## 相關文檔

-   [安裝錯誤處理 Workflow](../../workflows/add-error-handler.md)
-   [UI 組件使用規範](./ui-components.md)
-   [Vue I18n 文檔](https://vue-i18n.intlify.dev/)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
