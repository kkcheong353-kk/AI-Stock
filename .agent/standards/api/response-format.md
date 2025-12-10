# API Response Format Standard

## 概述 (Overview)

本文件定義了專案中所有 REST API 端點的標準回應格式。所有後端 Controller 必須遵循此規範，以確保前端能夠一致地處理 API 回應。

---

## 標準格式 (Standard Format)

所有 API 回應必須使用以下 JSON 結構（Envelope Pattern）：

```json
{
  "success": boolean,
  "message": string (optional),
  "data": object | array (optional),
  "error": string (optional)
}
```

### 欄位說明 (Field Descriptions)

| 欄位      | 類型                | 必填 | 說明                             |
| --------- | ------------------- | ---- | -------------------------------- |
| `success` | `boolean`           | ✅   | 表示請求是否成功執行             |
| `message` | `string`            | ❌   | 成功或操作的描述訊息（頂層欄位） |
| `data`    | `object` \| `array` | ❌   | 回傳的資料本體                   |
| `error`   | `string`            | ❌   | 錯誤訊息（僅在失敗時使用）       |

---

## 成功回應範例 (Success Response Examples)

### 1. 回傳單一物件資料

```typescript
// 範例：登入成功
res.json({
    success: true,
    message: "Login successful",
    data: {
        token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        user: {
            userId: "507f1f77bcf86cd799439011",
            username: "john_doe",
            email: "john@example.com",
            role: "user",
        },
    },
});
```

### 2. 回傳陣列資料

```typescript
// 範例：取得項目列表
res.json({
    success: true,
    data: [
        { id: "001", name: "Item 1", status: "active" },
        { id: "002", name: "Item 2", status: "pending" },
    ],
});
```

### 3. 僅回傳訊息（無資料本體）

```typescript
// 範例：Email 驗證成功
res.json({
    success: true,
    message: "Email verified successfully",
});
```

### 4. 包含訊息與資料

```typescript
// 範例：創建資源成功
res.json({
    success: true,
    message: "Resource created successfully",
    data: {
        id: "12345",
        createdAt: "2025-12-10T10:00:00Z",
    },
});
```

---

## 錯誤回應範例 (Error Response Examples)

### 1. 客戶端錯誤 (4xx)

```typescript
// 範例：缺少必填參數 (400 Bad Request)
res.status(400).json({
    success: false,
    error: "Missing required field: email",
});

// 範例：未授權 (401 Unauthorized)
res.status(401).json({
    success: false,
    error: "Invalid credentials",
});

// 範例：資源不存在 (404 Not Found)
res.status(404).json({
    success: false,
    error: "User not found",
});
```

### 2. 伺服器錯誤 (5xx)

```typescript
// 範例：內部伺服器錯誤 (500 Internal Server Error)
res.status(500).json({
    success: false,
    error: "Internal server error",
});
```

---

## HTTP Status Code 使用規範

| Status Code | 使用場景       | 範例                     |
| ----------- | -------------- | ------------------------ |
| 200         | 成功           | GET, PUT, DELETE 成功    |
| 201         | 資源創建成功   | POST 創建資源成功        |
| 400         | 請求參數錯誤   | 缺少必填欄位、格式錯誤   |
| 401         | 未認證         | Token 無效或過期         |
| 403         | 無權限         | 沒有存取權限             |
| 404         | 資源不存在     | 找不到指定的資源         |
| 409         | 資源衝突       | Email 已被註冊           |
| 500         | 伺服器內部錯誤 | 資料庫錯誤、未預期的錯誤 |

---

## 實作檢查清單

### Controller 實作檢查

-   [ ] 所有成功回應是否包含 `success: true`？
-   [ ] 所有錯誤回應是否包含 `success: false`？
-   [ ] 是否使用正確的 HTTP Status Code？
-   [ ] 錯誤訊息是否清晰且用戶友好？
-   [ ] 是否避免在錯誤訊息中洩漏敏感資訊？

### 前端處理檢查

-   [ ] 是否檢查 `success` 欄位來判斷請求是否成功？
-   [ ] 是否正確處理 `error` 欄位？
-   [ ] 是否處理所有可能的 HTTP Status Code？

---

## 相關文檔

-   [API 開發規範](./development.md)
-   [後端錯誤處理](../backend/error-handling.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-10 | 初始版本 | -    |
