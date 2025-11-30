# API Response Format Standard

## 概述 (Overview)

本文件定義了 TradingAgent 專案中所有 REST API 端點的標準回應格式。所有後端 Controller 必須遵循此規範，以確保前端能夠一致地處理 API 回應。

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
// 範例：取得歷史記錄列表
res.json({
    success: true,
    data: [
        { requestId: "req_001", ticker: "AAPL", status: "completed" },
        { requestId: "req_002", ticker: "TSLA", status: "pending" },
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
// 範例：開始分析
res.json({
    success: true,
    message: "Analysis started",
    data: {
        requestId: "req_12345",
        status: "pending",
        workflow: [...]
    }
});
```

---

## 錯誤回應範例 (Error Response Examples)

### 1. 客戶端錯誤 (4xx)

```typescript
// 範例：缺少必填參數 (400 Bad Request)
res.status(400).json({
    success: false,
    error: "Ticker, date, and marketType are required",
});

// 範例：未授權 (401 Unauthorized)
res.status(401).json({
    success: false,
    error: "Invalid credentials",
});

// 範例：資源不存在 (404 Not Found)
res.status(404).json({
    success: false,
    error: "Request not found",
});
```

### 2. 伺服器錯誤 (5xx)

```typescript
// 範例：內部伺服器錯誤 (500 Internal Server Error)
res.status(500).json({
    success: false,
    error: "Failed to start analysis",
});
```

---

## 特殊情況 (Special Cases)

### Server-Sent Events (SSE)

SSE 端點不使用標準的 JSON Envelope，而是使用事件流格式：

```typescript
// SSE 回應格式
res.write(
    `data: ${JSON.stringify({
        type: "initial" | "update" | "finish" | "error",
        requestId: "...",
        status: "...",
        // ... 其他欄位
    })}\n\n`
);
```

**注意**：SSE 是唯一的例外，不需要遵循標準 Envelope 格式。

---

## Controller 實作檢查清單 (Implementation Checklist)

在實作或修改 API 端點時，請確認：

-   [ ] 成功回應包含 `success: true`
-   [ ] 資料本體（如有）放在 `data` 欄位內
-   [ ] 操作訊息（如有）放在頂層 `message` 欄位
-   [ ] 錯誤回應包含 `success: false` 和 `error` 訊息
-   [ ] HTTP 狀態碼與回應內容一致（如 404 配合 "not found" 錯誤）
-   [ ] 避免在 `data` 內放置 `message` 欄位

---

## 前端使用範例 (Frontend Usage Example)

```typescript
// 標準處理方式
const response = await axiosInstance.post("/api/analysis/start", payload);

if (response.data.success) {
    // 存取資料：response.data.data
    const requestId = response.data.data.requestId;

    // 顯示訊息（如有）
    if (response.data.message) {
        toast.success(response.data.message);
    }
} else {
    // 處理錯誤
    console.error(response.data.error);
}
```

---

## 版本歷史 (Version History)

| 版本 | 日期       | 變更說明                                                     |
| ---- | ---------- | ------------------------------------------------------------ |
| 1.0  | 2025-11-30 | 初版發布，統一 `analysisController` 和 `authController` 格式 |

---

## 參考資料 (References)

-   [Implementation Plan - Unify API Response Format](../brain/implementation_plan.md)
-   [REST API Best Practices](https://restfulapi.net/)
