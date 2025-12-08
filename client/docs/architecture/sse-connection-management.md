# SSE 連線管理架構

## 概述

本文檔說明前端 SSE (Server-Sent Events) 連線管理的架構設計,包括連線生命週期、自動重連機制、狀態管理和資源優化策略。

## 核心組件

### 1. useUserRequestsStream

**用途**: 管理歷史請求列表的實時更新

**位置**: [`client/src/composables/useUserRequestsStream.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/composables/useUserRequestsStream.ts)

**特性**:

-   監聽所有用戶請求的狀態變化
-   自動斷線優化 (無進行中請求時)
-   智能重連 (僅在有進行中請求時)
-   管理員權限支援 (查看所有用戶請求)

### 2. useWorkflow

**用途**: 管理單一分析請求的詳細進度

**位置**: [`client/src/composables/useWorkflow.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/client/src/composables/useWorkflow.ts)

**特性**:

-   監聽特定請求的 workflow 更新
-   狀態重置機制 (切換請求時)
-   條件式重連 (僅在分析進行中時)

## 連線生命週期

```mermaid
stateDiagram-v2
    [*] --> Disconnected
    Disconnected --> Connecting: connect()
    Connecting --> Connected: onopen
    Connecting --> Error: onerror
    Connected --> Disconnected: disconnect()
    Connected --> Error: 連線中斷
    Error --> Reconnecting: 有進行中請求
    Error --> Disconnected: 無進行中請求
    Reconnecting --> Connecting: 重試
    Reconnecting --> Disconnected: 達到最大重試次數
```

## 資料流

### 列表型 SSE (useUserRequestsStream)

```mermaid
sequenceDiagram
    participant C as Component (HistoryPage)
    participant S as useUserRequestsStream
    participant E as EventSource
    participant B as Backend
    participant H as HistoryStore

    C->>S: connect()
    S->>S: 檢查 Token
    S->>E: new EventSourcePolyfill()
    E->>B: 建立 SSE 連線
    B->>E: initial (所有請求)
    E->>S: onmessage
    S->>H: setRequests()
    S->>S: checkAndAutoDisconnect()

    Note over B,E: 有請求更新時
    B->>E: update (單一請求)
    E->>S: onmessage
    S->>H: updateRequest()
    S->>S: checkAndAutoDisconnect()

    Note over S: 無進行中請求
    S->>E: close()

    C->>S: disconnect()
    S->>E: close()
```

### 詳情型 SSE (useWorkflow)

```mermaid
sequenceDiagram
    participant C as Component (DetailPage)
    participant W as useWorkflow
    participant E as EventSource
    participant B as Backend

    C->>W: connectSSE(requestId)
    W->>W: reset() - 清空舊狀態
    W->>W: loading = true
    W->>E: new EventSourcePolyfill()
    E->>B: 建立 SSE 連線
    B->>E: initial (workflow 狀態)
    E->>W: onmessage
    W->>W: 更新 workflow

    Note over B,E: Workflow 更新
    B->>E: update (step 更新)
    E->>W: onmessage
    W->>W: 更新特定 step

    Note over B,E: 分析完成
    B->>E: finish
    E->>W: onmessage
    W->>W: loading = false
    W->>E: close()
```

## 技術決策

### 為什麼使用 EventSourcePolyfill?

**原生 EventSource 的限制**:

-   不支援自定義 HTTP Headers
-   無法傳遞 Authorization Token

**EventSourcePolyfill 的優勢**:

```typescript
const es = new EventSourcePolyfill(url, {
    headers: {
        Authorization: `Bearer ${token}`, // ✅ 支援自定義 Header
    },
    heartbeatTimeout: 45000,
});
```

### 為什麼要自動斷線?

**問題**: 用戶可能長時間停留在 History 頁面,但沒有進行中的請求

**解決方案**: 自動斷線機制

```typescript
function checkAndAutoDisconnect() {
    const hasActive = store.requests.some((r) => r.status === "pending" || r.status === "processing");

    if (!hasActive && isConnected.value) {
        disconnect(); // 節省伺服器資源
    }
}
```

**效益**:

-   減少伺服器連線數
-   降低記憶體使用
-   減少網路流量

### 為什麼要智能重連?

**問題**: 網路中斷時,盲目重連會浪費資源

**解決方案**: 條件式重連

```typescript
// useUserRequestsStream: 只在有進行中請求時重連
const hasActive = store.requests.some((r) => r.status === "pending" || r.status === "processing");
if (!hasActive) {
    return; // 不重連
}

// useWorkflow: 只在分析進行中時重連
if (status.value === "pending" || status.value === "processing") {
    // 重連邏輯
}
```

### 為什麼要狀態重置?

**問題**: 切換請求時,如果 SSE 連線失敗,會顯示舊請求的數據

**解決方案**: 在建立新連線前清空狀態

```typescript
function connectSSE(requestId: string) {
    reset(); // ✅ 先清空舊狀態
    loading.value = true;
    // 建立新連線...
}
```

## 狀態管理

### 連線狀態

| 狀態                             | 說明       | UI 顯示          |
| -------------------------------- | ---------- | ---------------- |
| `isConnected: true`              | 已連線     | 🟢 即時更新      |
| `isReconnecting: true`           | 重連中     | 🟡 重新連線中... |
| `error: string`                  | 連線錯誤   | 🔴 連線中斷      |
| `isConnected: false` + 無 active | 已自動斷線 | ⚪ 已自動斷線    |

### 重連策略

**指數退避 (Exponential Backoff)**:

```typescript
const delay = BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttempts);
// 1s → 2s → 4s → 8s → 16s
```

**最大重試次數**:

-   `useUserRequestsStream`: 5 次
-   `useWorkflow`: 3 次

## 生命週期管理

### Component 層責任

```typescript
// HistoryPage.vue
const { connect, disconnect } = useUserRequestsStream();

onMounted(() => {
    connect(); // ✅ Component 控制連線
});

onUnmounted(() => {
    disconnect(); // ✅ Component 控制斷線
});
```

### Composable 層責任

```typescript
// useUserRequestsStream.ts
export function useUserRequestsStream() {
    // ❌ 不在 Composable 中使用 onUnmounted
    // ✅ 只提供 connect/disconnect 方法

    return {
        connect,
        disconnect,
        isConnected,
        isReconnecting,
        error,
    };
}
```

**原因**:

-   職責分離: Component 管理生命週期
-   靈活性: 允許手動控制連線時機
-   一致性: 與 `useWorkflow` 模式統一

## 錯誤處理

### Token 驗證

```typescript
function connect() {
    const token = authStore.token;

    if (!token) {
        console.warn("No auth token available, skipping SSE connection");
        return; // ✅ 提前返回,避免無效連線
    }

    // 建立連線...
}
```

### 連線錯誤

```typescript
es.onerror = (err: any) => {
    console.error("❌ SSE connection error:", err);
    isConnected.value = false;
    error.value = "Connection lost";

    // 清理資源
    if (eventSource) {
        eventSource.close();
        eventSource = null;
    }

    // 條件式重連
    if (shouldReconnect()) {
        scheduleReconnect();
    }
};
```

## 資源清理

### disconnect() 必須清理的資源

```typescript
function disconnect() {
    // 1. 清除重連 timeout
    if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
    }

    // 2. 關閉 EventSource
    if (eventSource) {
        eventSource.close();
        eventSource = null;
    }

    // 3. 重置狀態
    isConnected.value = false;
    isReconnecting.value = false;
    reconnectAttempts = 0;
}
```

## 效能優化

### 1. 自動斷線

**觸發時機**: 收到 `initial` 或 `update` 訊息後

**檢查邏輯**:

```typescript
const hasActive = store.requests.some((r) => r.status === "pending" || r.status === "processing");
```

**效益**: 減少 50%+ 的閒置連線

### 2. 心跳機制

**後端**: 每 30 秒發送心跳

```typescript
setInterval(() => {
    res.write(`:heartbeat\n\n`);
}, 30000);
```

**前端**: `heartbeatTimeout: 45000` (45 秒)

**效益**: 及時偵測連線中斷

### 3. 條件式重連

**效益**: 避免不必要的重連,減少伺服器負載

## 相關文檔

-   [實時更新功能](../features/realtime-updates.md)
-   [後端 SSE 實作](../../../server/docs/architecture/sse-implementation.md)
-   [SSE 實作指南](../../../.agent/instructions/sse-implementation.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
