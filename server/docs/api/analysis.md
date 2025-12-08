# 分析 API

## POST /api/analysis/analyze

開始新分析 (需認證)

**請求**:

```json
{
    "ticker": "AAPL",
    "date": "2024-01-15T14:30:00Z",
    "marketType": "US"
}
```

**回應**:

```json
{
    "success": true,
    "data": {
        "requestId": "req_20240115_AAPL_1234567890",
        "status": "pending"
    }
}
```

## GET /api/analysis/requests

取得使用者的分析請求 (需認證)

**查詢參數**:

-   `page` (number, optional): 頁碼 (預設: 1)
-   `limit` (number, optional): 每頁筆數 (預設: 20)

**回應**:

```json
{
    "success": true,
    "data": {
        "requests": [
            {
                "requestId": "req_20240115_AAPL_1234567890",
                "ticker": "AAPL",
                "marketType": "US",
                "status": "completed",
                "progress": 100,
                "proposal": "買入",
                "riskLevel": 35,
                "createdAt": "2024-01-15T14:30:00Z"
            }
        ],
        "total": 50,
        "page": 1,
        "limit": 20
    }
}
```

## GET /api/analysis/requests/:id

取得單一分析請求 (需認證)

**回應**:

```json
{
    "success": true,
    "data": {
        "requestId": "req_20240115_AAPL_1234567890",
        "ticker": "AAPL",
        "status": "completed",
        "workflow": [
            {
                "id": "market",
                "label": "Market Analysis",
                "status": "completed",
                "reportId": "507f1f77bcf86cd799439011"
            }
        ],
        "tokenUsage": {
            "inputTokens": 5000,
            "outputTokens": 2000,
            "totalTokens": 7000
        },
        "duration": 45000
    }
}
```

## GET /api/analysis/status-stream

SSE 狀態串流 - 單一請求 (需認證)

**查詢參數**:

-   `requestId` (string, required): 請求 ID
-   `token` (string, required): JWT Token

**SSE 事件**:

```
event: step_update
data: {"stepId":"market","stepStatus":"processing"}

event: report
data: {"stepId":"market","report":{...}}

event: finish
data: {"tokenUsage":{...},"duration":45000}
```

## GET /api/analysis/user-requests-stream

SSE 狀態串流 - 所有請求 (需認證)

**查詢參數**:

-   `token` (string, required): JWT Token

## POST /api/analysis/re-analyze/:id

重新分析 (需認證)

**回應**:

```json
{
    "success": true,
    "data": {
        "requestId": "req_20240115_AAPL_1234567890",
        "status": "pending"
    }
}
```

## DELETE /api/analysis/requests/:id

刪除分析請求 (軟刪除,需認證)

**回應**:

```json
{
    "success": true,
    "data": {
        "message": "Request deleted successfully"
    }
}
```

相關文檔: [分析引擎](../features/analysis-engine.md), [實時更新](../features/realtime-updates.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
