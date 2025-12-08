# 實時更新功能

## 功能概述

實時更新功能透過 Server-Sent Events (SSE) 技術,向前端推送分析請求的狀態變化,實現即時的進度更新和狀態同步。

## API 端點

### GET /api/analysis/events/user

**描述**: 訂閱用戶分析請求列表的實時更新

**認證**: 需要 JWT Token (透過 Authorization Header)

**權限**:

-   一般用戶: 只接收自己的請求更新
-   管理員: 接收所有用戶的請求更新

**請求範例**:

```http
GET /api/analysis/events/user HTTP/1.1
Host: localhost:3000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**回應格式** (SSE):

#### Initial 事件

```json
data: {
    "type": "initial",
    "requests": [
        {
            "requestId": "req_123",
            "userId": "user_456",
            "ticker": "AAPL",
            "tradingDateStr": "2024-12-08",
            "marketType": "US",
            "status": "processing",
            "progress": 45,
            "proposal": null,
            "riskLevel": null,
            "error": null,
            "createdAt": "2024-12-08T10:00:00.000Z"
        }
    ]
}
```

#### Update 事件

```json
data: {
    "type": "update",
    "requestId": "req_123",
    "userId": "user_456",
    "status": "completed",
    "progress": 100,
    "proposal": "BUY",
    "riskLevel": 3
}
```

#### Error 事件

```json
data: {
    "type": "error",
    "error": "Failed to setup stream"
}
```

**心跳**:

```
:heartbeat
```

每 30 秒發送一次,保持連線活躍。

---

### GET /api/analysis/events/:requestId

**描述**: 訂閱特定分析請求的 Workflow 詳細更新

**認證**: 需要 JWT Token

**權限**:

-   用戶只能訂閱自己的請求
-   管理員可以訂閱任何請求

**請求參數**:
| 參數 | 類型 | 必填 | 說明 |
|------|------|------|------|
| requestId | string | 是 | 分析請求 ID |

**請求範例**:

```http
GET /api/analysis/events/req_123 HTTP/1.1
Host: localhost:3000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**回應格式** (SSE):

#### Initial 事件

```json
data: {
    "type": "initial",
    "requestId": "req_123",
    "status": "processing",
    "workflow": [
        {
            "id": "step_1",
            "name": "基本面分析",
            "description": "分析公司財務數據",
            "status": "completed",
            "report": {
                "summary": "...",
                "details": { /* ... */ }
            }
        },
        {
            "id": "step_2",
            "name": "技術面分析",
            "description": "分析技術指標",
            "status": "processing",
            "report": null
        }
    ],
    "ticker": "AAPL",
    "tradingDateStr": "2024-12-08",
    "marketType": "US",
    "proposal": null,
    "riskLevel": null,
    "createdAt": "2024-12-08T10:00:00.000Z",
    "tokenUsage": 5000,
    "duration": 15000
}
```

#### Update 事件 - Step 更新

```json
data: {
    "type": "update",
    "status": "processing",
    "stepUpdate": {
        "stepId": "step_2",
        "stepStatus": "completed",
        "report": {
            "summary": "技術指標分析完成",
            "details": { /* ... */ }
        }
    },
    "tokenUsage": 8000,
    "duration": 25000
}
```

#### Finish 事件 - 分析完成

```json
data: {
    "type": "finish",
    "status": "completed",
    "proposal": "BUY",
    "riskLevel": 3,
    "tokenUsage": 15000,
    "duration": 45000
}
```

#### Error 事件

```json
data: {
    "type": "error",
    "error": "Analysis failed"
}
```

**錯誤碼**:
| 錯誤碼 | 說明 |
|--------|------|
| 401 | 未授權 (Token 無效或過期) |
| 403 | 無權限訪問此請求 |
| 404 | 請求不存在 |

---

## 後端實作

### Controller 實作

**位置**: [`server/src/controllers/analysisController.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/controllers/analysisController.ts)

#### getUserRequestsStream

```typescript
export const getUserRequestsStream = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const role = req.user!.role;

    // 1. 設置 SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();

    // 2. 心跳機制
    const heartbeatInterval = setInterval(() => {
        res.write(`:heartbeat\n\n`);
    }, 30000);

    try {
        // 3. 查詢初始請求列表 (根據權限)
        const query: any = { isDeleted: false };
        if (role === "user") {
            query.userId = userId;
        }
        const requests = await AnalysisRequest.find(query).sort({ createdAt: -1 });

        // 4. 發送初始狀態
        res.write(`data: ${JSON.stringify({ type: "initial", requests })}\n\n`);

        // 5. 監聽更新事件
        const listener = (data: any) => {
            if (role === "admin" || data.userId === userId) {
                res.write(`data: ${JSON.stringify(data)}\n\n`);
            }
        };
        statusEmitter.on("user:request:update", listener);

        // 6. 清理資源
        req.on("close", () => {
            statusEmitter.off("user:request:update", listener);
            clearInterval(heartbeatInterval);
        });
    } catch (error) {
        clearInterval(heartbeatInterval);
        res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to setup stream" })}\n\n`);
        res.end();
    }
};
```

#### getStatusStream

```typescript
export const getStatusStream = async (req: Request, res: Response) => {
    const requestId = req.params.requestId;
    const userId = req.user!.userId;
    const role = req.user!.role;

    // 1. 查詢請求並檢查權限
    const request = await AnalysisRequest.findOne({ requestId });
    if (!request) {
        return res.status(404).json({ error: "Request not found" });
    }
    if (role !== "admin" && request.userId.toString() !== userId.toString()) {
        return res.status(403).json({ error: "Forbidden" });
    }

    // 2. 設置 SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    // ... (同上)

    // 3. 發送初始 workflow 狀態
    res.write(
        `data: ${JSON.stringify({
            type: "initial",
            requestId,
            status: request.status,
            workflow: request.workflow,
            // ...
        })}\n\n`
    );

    // 4. 監聽更新事件
    const listener = (data: any) => {
        if (data.requestId === requestId) {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
    };
    statusEmitter.on("analysis:status:update", listener);

    // 5. 清理資源
    req.on("close", () => {
        statusEmitter.off("analysis:status:update", listener);
        clearInterval(heartbeatInterval);
    });
};
```

### EventEmitter 使用

**位置**: [`server/src/events/statusEmitter.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/events/statusEmitter.ts)

```typescript
import { EventEmitter } from "events";

export const statusEmitter = new EventEmitter();

// 設置最大監聽器數量 (避免警告)
statusEmitter.setMaxListeners(100);
```

### 發送更新事件

在 Workflow Manager 或其他業務邏輯中:

```typescript
import { statusEmitter } from "../events/statusEmitter";

// 發送用戶請求更新
statusEmitter.emit("user:request:update", {
    type: "update",
    requestId: request.requestId,
    userId: request.userId,
    status: request.status,
    progress: request.progress,
    proposal: request.proposal,
    riskLevel: request.riskLevel,
});

// 發送分析狀態更新
statusEmitter.emit("analysis:status:update", {
    type: "update",
    requestId: request.requestId,
    status: request.status,
    stepUpdate: {
        stepId: step.id,
        stepStatus: step.status,
        report: step.report,
    },
    tokenUsage: request.totalTokenUsage,
    duration: request.totalDuration,
});

// 發送完成事件
statusEmitter.emit("analysis:status:update", {
    type: "finish",
    requestId: request.requestId,
    status: "completed",
    proposal: request.proposal,
    riskLevel: request.riskLevel,
    tokenUsage: request.totalTokenUsage,
    duration: request.totalDuration,
});
```

## 配置選項

### 環境變數

目前 SSE 相關配置硬編碼在程式中,未來可考慮移至環境變數:

```env
# SSE 配置
SSE_HEARTBEAT_INTERVAL=30000  # 心跳間隔 (ms)
SSE_MAX_CONNECTIONS=1000      # 最大連線數
```

### 常數配置

```typescript
// server/src/controllers/analysisController.ts
const HEARTBEAT_INTERVAL = 30000; // 30 秒
```

## 監控與日誌

### 連線日誌

```typescript
console.log(`🔌 [User:${userId}|${role}] Client connected to SSE stream`);
console.log(`🔌 [User:${userId}] Client disconnected from SSE stream`);
```

### 錯誤日誌

```typescript
console.error(`❌ [User:${userId}] Failed to setup SSE stream:`, error);
```

### 效能監控

建議實作連線數監控:

```typescript
let activeConnections = 0;

export const getUserRequestsStream = async (req: Request, res: Response) => {
    activeConnections++;
    console.log(`📊 Active SSE connections: ${activeConnections}`);

    req.on("close", () => {
        activeConnections--;
        console.log(`📊 Active SSE connections: ${activeConnections}`);
    });
};
```

## 注意事項

### 1. 記憶體管理

**必須**在 `req.on("close")` 中清理資源:

-   移除 EventEmitter listeners
-   清除 setInterval
-   避免記憶體洩漏

### 2. 連線數限制

Node.js 單一進程可處理數萬個連線,但需注意:

-   EventEmitter 的 listener 數量
-   setInterval 的數量
-   記憶體使用量

### 3. 權限檢查

**必須**在兩個地方檢查權限:

1. 初始查詢時
2. 事件監聽器中

### 4. CORS 設定

開發環境使用 `Access-Control-Allow-Origin: *`

生產環境應設定為前端域名:

```typescript
res.setHeader("Access-Control-Allow-Origin", process.env.CLIENT_URL);
```

### 5. 錯誤處理

**必須**使用 try-catch 包裝 SSE 邏輯,並在錯誤時:

-   清理資源
-   發送錯誤事件
-   關閉連線

## 故障排除

### 連線無法建立

**檢查項目**:

1. JWT Token 是否有效
2. CORS 設定是否正確
3. 後端服務是否正常運行

### 連線頻繁中斷

**可能原因**:

1. 心跳間隔過長
2. 網路不穩定
3. 代理伺服器超時

**解決方法**:

-   調整心跳間隔
-   檢查網路環境
-   配置代理伺服器超時設定

### 記憶體洩漏

**檢查項目**:

1. 是否正確移除 EventEmitter listeners
2. 是否清除 setInterval
3. 使用 `process.memoryUsage()` 監控記憶體

## 相關文檔

-   [SSE 實作架構](../architecture/sse-implementation.md)
-   [前端實時更新功能](../../../client/docs/features/realtime-updates.md)
-   [SSE 實作指南](../../../.agent/instructions/sse-implementation.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
