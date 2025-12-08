# SSE 實作架構

## 概述

本文檔說明後端 Server-Sent Events (SSE) 的實作架構,包括連線管理、事件廣播、權限控制和資源清理機制。

## 核心組件

### 1. SSE Controller

**位置**: [`server/src/controllers/analysisController.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/controllers/analysisController.ts)

**端點**:

-   `GET /api/analysis/events/user` - 用戶請求列表更新
-   `GET /api/analysis/events/:requestId` - 單一請求詳細更新

### 2. Event Emitter

**位置**: [`server/src/events/statusEmitter.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/events/statusEmitter.ts)

**事件類型**:

-   `user:request:update` - 用戶請求狀態更新
-   `analysis:status:update` - 分析狀態更新

## 連線管理

### SSE Headers 設置

```typescript
export const getUserRequestsStream = async (req: Request, res: Response) => {
    // 設置 SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();
};
```

**Header 說明**:

-   `Content-Type: text/event-stream` - 標識為 SSE 連線
-   `Cache-Control: no-cache` - 禁止快取
-   `Connection: keep-alive` - 保持連線
-   `Access-Control-Allow-Origin: *` - 允許跨域 (開發環境)

### 心跳機制

```typescript
const heartbeatInterval = setInterval(() => {
    res.write(`:heartbeat\n\n`); // SSE 註釋格式
}, 30000); // 每 30 秒發送一次
```

**目的**:

-   保持連線活躍
-   及時偵測連線中斷
-   防止代理伺服器超時

## 資料流

### 用戶請求列表更新流程

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth Middleware
    participant H as getUserRequestsStream
    participant D as MongoDB
    participant E as StatusEmitter
    participant W as Workflow Manager

    C->>A: GET /api/analysis/events/user
    A->>A: 驗證 JWT Token
    A->>H: req.user = { userId, role }
    H->>H: 設置 SSE Headers
    H->>D: 查詢初始請求列表
    Note over H,D: 一般用戶: userId 過濾<br/>管理員: 無過濾
    D->>H: 返回請求列表
    H->>C: initial 事件
    H->>E: 註冊 listener

    Note over W,E: 當有請求更新時
    W->>E: emit('user:request:update', data)
    E->>H: listener(data)
    H->>H: 權限檢查
    Note over H: 管理員: 全部發送<br/>用戶: 僅發送自己的
    H->>C: update 事件

    Note over C: 用戶關閉頁面
    C->>H: 連線中斷
    H->>E: 移除 listener
    H->>H: 清除 heartbeat
```

### 單一請求詳細更新流程

```mermaid
sequenceDiagram
    participant C as Client
    participant H as getStatusStream
    participant D as MongoDB
    participant E as StatusEmitter
    participant W as Workflow Manager

    C->>H: GET /api/analysis/events/:requestId
    H->>D: 查詢請求詳情
    D->>H: 返回 request + workflow
    H->>C: initial 事件
    H->>E: 註冊 listener

    Note over W: Step 完成
    W->>E: emit('analysis:status:update')
    E->>H: listener(data)
    H->>H: 檢查 requestId
    H->>C: update 事件

    Note over W: 分析完成
    W->>E: emit('analysis:status:update', finish)
    E->>H: listener(data)
    H->>C: finish 事件
    H->>H: 關閉連線
```

## 權限控制

### 用戶請求列表權限

```typescript
export const getUserRequestsStream = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const role = req.user!.role;

    // 1. 初始查詢權限
    const query: any = { isDeleted: false };
    if (role === "user") {
        query.userId = userId; // 一般用戶只看自己的
    }
    // 管理員看所有

    const requests = await AnalysisRequest.find(query);

    // 2. 更新事件權限
    const listener = (data: any) => {
        // 管理員接收所有更新
        if (role === "admin") {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
        // 一般用戶只接收自己的更新
        else if (data.userId && data.userId.toString() === userId.toString()) {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
    };

    statusEmitter.on("user:request:update", listener);
};
```

### 單一請求權限

```typescript
export const getStatusStream = async (req: Request, res: Response) => {
    const requestId = req.params.requestId;
    const userId = req.user!.userId;
    const role = req.user!.role;

    // 查詢請求
    const request = await AnalysisRequest.findOne({ requestId });

    // 權限檢查
    if (!request) {
        return res.status(404).json({ error: "Request not found" });
    }

    if (role !== "admin" && request.userId.toString() !== userId.toString()) {
        return res.status(403).json({ error: "Forbidden" });
    }

    // 建立 SSE 連線...
};
```

## 事件廣播

### 發送事件格式

```typescript
// Initial 事件
res.write(
    `data: ${JSON.stringify({
        type: "initial",
        requests: [...],
    })}\n\n`
);

// Update 事件
res.write(
    `data: ${JSON.stringify({
        type: "update",
        requestId: "...",
        status: "...",
        // ...
    })}\n\n`
);

// Error 事件
res.write(
    `data: ${JSON.stringify({
        type: "error",
        error: "...",
    })}\n\n`
);
```

### EventEmitter 使用

```typescript
// 在 Workflow Manager 中發送事件
import { statusEmitter } from "../events/statusEmitter";

// 發送用戶請求更新
statusEmitter.emit("user:request:update", {
    type: "update",
    requestId: request.requestId,
    userId: request.userId,
    status: request.status,
    progress: request.progress,
    // ...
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
});
```

## 資源清理

### 連線關閉處理

```typescript
export const getUserRequestsStream = async (req: Request, res: Response) => {
    const heartbeatInterval = setInterval(() => {
        res.write(`:heartbeat\n\n`);
    }, 30000);

    const listener = (data: any) => {
        // 處理事件...
    };

    statusEmitter.on("user:request:update", listener);

    // ✅ 監聽連線關閉
    req.on("close", () => {
        console.log(`🔌 Client disconnected from SSE stream`);

        // 1. 移除 EventEmitter listener
        statusEmitter.off("user:request:update", listener);

        // 2. 清除心跳 interval
        clearInterval(heartbeatInterval);
    });
};
```

**重要性**:

-   防止記憶體洩漏
-   釋放 EventEmitter 資源
-   停止無用的心跳發送

## 錯誤處理

### try-catch 包裝

```typescript
export const getUserRequestsStream = async (req: Request, res: Response) => {
    const heartbeatInterval = setInterval(() => {
        res.write(`:heartbeat\n\n`);
    }, 30000);

    try {
        // SSE 邏輯...
    } catch (error) {
        console.error("Failed to setup SSE stream:", error);

        // 清理資源
        clearInterval(heartbeatInterval);

        // 發送錯誤並關閉連線
        res.write(
            `data: ${JSON.stringify({
                type: "error",
                error: "Failed to setup stream",
            })}\n\n`
        );
        res.end();
    }
};
```

## 效能優化

### 1. 條件式廣播

```typescript
const listener = (data: any) => {
    // ✅ 只發送給有權限的用戶
    if (role === "admin" || data.userId === userId) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    }
    // ❌ 不要無條件廣播
};
```

### 2. 資料過濾

```typescript
// ✅ 只查詢必要的欄位
const requests = await AnalysisRequest.find(query).select("requestId ticker status progress proposal riskLevel createdAt").sort({ createdAt: -1 });

// ❌ 避免查詢所有欄位
const requests = await AnalysisRequest.find(query);
```

### 3. 連線數監控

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

## 安全性考量

### 1. JWT 驗證

所有 SSE 端點都必須經過 `authenticateJWT` middleware:

```typescript
router.get("/events/user", authenticateJWT, getUserRequestsStream);
router.get("/events/:requestId", authenticateJWT, getStatusStream);
```

### 2. 權限檢查

-   一般用戶只能訂閱自己的請求
-   管理員可以訂閱所有請求
-   必須在初始查詢和事件監聽器中都檢查權限

### 3. 資料過濾

-   不要在 SSE 事件中包含敏感資訊 (如密碼、API Key)
-   只發送前端需要的欄位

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

### 效能日誌

```typescript
console.log(`📊 Active SSE connections: ${activeConnections}`);
console.log(`📤 Broadcasting update to ${listenerCount} clients`);
```

## 相關文檔

-   [實時更新功能](../features/realtime-updates.md)
-   [前端 SSE 連線管理](../../../client/docs/architecture/sse-connection-management.md)
-   [SSE 實作指南](../../../.agent/instructions/sse-implementation.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
