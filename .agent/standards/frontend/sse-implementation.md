---
description: Server-Sent Events (SSE) Implementation Guide
---

# SSE Implementation Guide

## 概述 (Overview)

本文件定義了專案中 Server-Sent Events (SSE) 的標準實作模式。所有 SSE 相關的 Composable 和 Controller 都必須遵循此規範，以確保連線的穩定性、資源效率和一致的錯誤處理。

---

## 核心原則

1. **使用 EventSourcePolyfill**：支援自定義 Header (Authorization)
2. **Token 驗證**：連線前必須檢查 Token 是否存在
3. **自動重連**：網路中斷時智能重連
4. **資源優化**：無需求時自動斷線
5. **狀態管理**：清晰的連線狀態與生命週期管理

---

## 前端實作規範 (Frontend)

### 1. Composable 結構

所有 SSE Composable 必須包含以下元素：

```typescript
import { ref } from "vue";
import { EventSourcePolyfill } from "event-source-polyfill";
import { useAuthStore } from "@/stores/authStore";
import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";

export function useMySSEStream() {
    // 狀態管理
    const isConnected = ref(false);
    const isReconnecting = ref(false);
    const error = ref<string | null>(null);

    // 連線管理
    let eventSource: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 3; // 或 5，視需求而定

    // 必須導出的方法
    return {
        connect,
        disconnect,
        isConnected,
        isReconnecting,
        error,
    };
}
```

### 2. Token 驗證

**規則**：在建立連線前，必須驗證 Token 是否存在。

```typescript
function connect() {
    const authStore = useAuthStore();
    const token = authStore.token;

    if (!token) {
        console.warn("No auth token available, skipping SSE connection");
        return; // 或 return null
    }

    // 繼續建立連線...
}
```

### 3. 使用 EventSourcePolyfill

**規則**：必須使用 `EventSourcePolyfill` 而非原生 `EventSource`，以支援自定義 Header。

```typescript
const es = new EventSourcePolyfill(url, {
    headers: {
        Authorization: `Bearer ${token}`,
    },
    heartbeatTimeout: 45000, // 45 秒
});
```

### 4. 事件處理器設置

**規則**：使用局部變數設置事件處理器，避免不必要的類型斷言。

```typescript
// ✅ 正確：使用局部變數
const es = new EventSourcePolyfill(url, options);

es.onopen = () => {
    console.log("✅ SSE connection established");
    isConnected.value = true;
    reconnectAttempts = 0; // 重置重連次數
};

es.onmessage = (event: MessageEvent) => {
    // 處理訊息
};

es.onerror = (err: any) => {
    // 錯誤處理
};

// 最後賦值給外部變數
eventSource = es as any;
```

```typescript
// ❌ 錯誤：直接賦值後使用斷言
eventSource = new EventSourcePolyfill(url, options) as any;
eventSource!.onopen = () => {
    /* ... */
}; // 需要 ! 斷言
```

### 5. 自動重連邏輯

**規則**：在 `onerror` 中實作指數退避重連，但需檢查是否有必要重連。

#### 5.1 列表型 SSE (useUserRequestsStream)

**檢查條件**：只在有進行中的請求時重連。

```typescript
es.onerror = (err: any) => {
    console.error("❌ SSE connection error:", err);
    isConnected.value = false;
    error.value = "Connection lost";

    if (eventSource) {
        eventSource.close();
        eventSource = null;
    }

    // 檢查是否有進行中的請求
    const hasActive = store.requests.some((r) => r.status === "pending" || r.status === "processing");

    if (!hasActive) {
        console.log("📴 No active requests, skipping reconnection");
        error.value = null; // 清除錯誤狀態
        isReconnecting.value = false;
        return;
    }

    // 有進行中的請求才重連
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        const delay = BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttempts);
        console.log(`🔄 Reconnecting in ${delay}ms...`);

        isReconnecting.value = true;
        reconnectAttempts++;

        reconnectTimeout = setTimeout(() => connect(), delay);
    } else {
        console.error("❌ Max reconnection attempts reached");
        error.value = "Failed to reconnect";
        isReconnecting.value = false;
    }
};
```

#### 5.2 詳情型 SSE (useWorkflow)

**檢查條件**：只在分析仍在進行中時重連。

```typescript
es.onerror = (err: any) => {
    console.error("SSE connection error:", err);

    if (eventSource) {
        eventSource.close();
    }

    // 只在分析仍在進行中時重連
    if (status.value === "pending" || status.value === "processing") {
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            const delay = 2000 * Math.pow(2, reconnectAttempts);
            reconnectAttempts++;
            reconnectTimeout = setTimeout(() => connectSSE(requestId), delay);
        } else {
            analysisMetaInfo.error = "Connection lost. Please refresh the page.";
            loading.value = false;
        }
    } else {
        loading.value = false;
    }
};
```

### 6. 自動斷線邏輯 (列表型 SSE)

**規則**：當沒有進行中的請求時，立即斷線以節省資源。

```typescript
function checkAndAutoDisconnect() {
    const hasActive = store.requests.some((r) => r.status === "pending" || r.status === "processing");

    if (!hasActive && isConnected.value) {
        console.log("📴 No active requests, disconnecting immediately");
        disconnect();
    }
}

// 在收到 initial 或 update 訊息後調用
es.onmessage = (event: MessageEvent) => {
    const data = JSON.parse(event.data);

    if (data.type === "initial") {
        store.setRequests(data.requests);
        checkAndAutoDisconnect(); // ✅ 檢查是否需要斷線
    } else if (data.type === "update") {
        store.updateRequest(data);
        checkAndAutoDisconnect(); // ✅ 檢查是否需要斷線
    }
};
```

### 7. 狀態重置 (詳情型 SSE)

**規則**：在建立新連線前，必須清空舊狀態，避免顯示錯誤的數據。

```typescript
function reset() {
    // 斷開舊連線
    disconnectSSE();

    // 清空狀態
    workflow.value = [];
    analysisMetaInfo.error = null;
    // ... 清空其他狀態
    status.value = "pending";
    loading.value = false; // 重置載入狀態
}

function connectSSE(requestId: string) {
    // ✅ 先重置狀態
    reset();
    // ✅ 設置載入狀態
    loading.value = true;

    // 建立新連線...
}
```

### 8. 生命週期管理

**規則**：連線和斷線的控制權應在 Component 層，而非 Composable 層。

```typescript
// ❌ 錯誤：在 Composable 中自動清理
import { onUnmounted } from "vue";

export function useMySSE() {
    onUnmounted(() => {
        disconnect(); // ❌ 不要這樣做
    });
}
```

```typescript
// ✅ 正確：在 Component 中控制生命週期
// Component (HistoryPage.vue)
import { onMounted, onUnmounted } from "vue";

const { connect, disconnect } = useUserRequestsStream();

onMounted(() => {
    connect();
});

onUnmounted(() => {
    disconnect();
});
```

### 9. 斷線清理

**規則**：`disconnect()` 必須清理所有資源。

```typescript
function disconnect() {
    console.log("🔌 Disconnecting from SSE");

    // 清除重連 timeout
    if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
    }

    // 關閉連線
    if (eventSource) {
        eventSource.close();
        eventSource = null;
    }

    // 重置狀態
    isConnected.value = false;
    isReconnecting.value = false;
    reconnectAttempts = 0;
}
```

---

## 後端實作規範 (Backend)

### 1. SSE Headers 設置

```typescript
export const getMySSEStream = async (req: Request, res: Response) => {
    // 設置 SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();
};
```

### 2. 心跳機制

**規則**：每 30 秒發送一次心跳，保持連線活躍。

```typescript
const heartbeatInterval = setInterval(() => {
    res.write(`:heartbeat\n\n`); // SSE 註釋格式
}, 30000); // 30 秒
```

### 3. 初始狀態發送

```typescript
// 發送初始狀態
res.write(
    `data: ${JSON.stringify({
        type: "initial",
        // ... 初始數據
    })}\n\n`
);
```

### 4. EventEmitter 監聽

```typescript
const listener = (data: any) => {
    // 過濾邏輯（如需要）
    if (shouldSendToThisClient(data)) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    }
};

statusEmitter.on("event:name", listener);
```

### 5. 清理邏輯

**規則**：必須在連線關閉時清理所有資源。

```typescript
req.on("close", () => {
    console.log(`🔌 Client disconnected from SSE stream`);
    statusEmitter.off("event:name", listener);
    clearInterval(heartbeatInterval);
});
```

### 6. 錯誤處理

```typescript
try {
    // SSE 邏輯
} catch (error) {
    console.error("Failed to setup SSE stream:", error);
    clearInterval(heartbeatInterval);
    res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to setup stream" })}\n\n`);
    res.end();
}
```

---

## UI 狀態指示器

**規則**：必須提供清晰的連線狀態反饋。

```vue
<Tag v-if="isConnected" value="即時更新" severity="success" icon="pi pi-check-circle" />
<Tag v-else-if="isReconnecting" value="重新連線中..." severity="warn" icon="pi pi-spin pi-spinner" />
<Tag v-else-if="hasActiveRequests" value="連線中斷" severity="danger" icon="pi pi-times-circle" />
<Tag v-else value="已自動斷線" severity="secondary" icon="pi pi-pause-circle" v-tooltip.top="'無進行中的分析，已自動斷開以節省資源'" />
```

---

## 實作檢查清單

### 前端 Composable

-   [ ] 使用 `EventSourcePolyfill` 而非原生 `EventSource`
-   [ ] 連線前檢查 Token 是否存在
-   [ ] 使用局部變數設置事件處理器
-   [ ] 實作自動重連邏輯（指數退避）
-   [ ] 在重連前檢查是否有必要（有 active 請求/狀態）
-   [ ] 實作 `disconnect()` 清理所有資源
-   [ ] 導出 `isConnected`, `isReconnecting`, `error` 狀態
-   [ ] 不在 Composable 中使用 `onUnmounted`

### 前端 Component

-   [ ] 在 `onMounted` 中調用 `connect()`
-   [ ] 在 `onUnmounted` 或 `onBeforeRouteLeave` 中調用 `disconnect()` 或 `reset()`
-   [ ] 提供 UI 狀態指示器
-   [ ] 實作自動重連 watcher（如需要）

### 後端 Controller

-   [ ] 設置正確的 SSE Headers
-   [ ] 實作 30 秒心跳機制
-   [ ] 發送初始狀態
-   [ ] 監聽 `req.on("close")` 並清理資源
-   [ ] 清理 `setInterval` 和 EventEmitter listeners
-   [ ] 實作錯誤處理

---

## 常見錯誤模式

### ❌ 錯誤 1：未檢查 Token

```typescript
// 問題：Token 為 null 時仍嘗試連線
function connect() {
    const es = new EventSourcePolyfill(url, {
        headers: {
            Authorization: `Bearer ${authStore.token}`, // token 可能是 null!
        },
    });
}
```

### ❌ 錯誤 2：無條件重連

```typescript
// 問題：即使沒有進行中的請求也重連，浪費資源
es.onerror = () => {
    setTimeout(() => connect(), 2000); // ❌ 無條件重連
};
```

### ❌ 錯誤 3：未清理資源

```typescript
// 問題：reconnectTimeout 未清除，可能導致 memory leak
function disconnect() {
    if (eventSource) {
        eventSource.close();
    }
    // ❌ 忘記清除 reconnectTimeout
}
```

### ❌ 錯誤 4：狀態未重置

```typescript
// 問題：切換請求時未清空舊狀態，可能顯示錯誤數據
function connectSSE(newRequestId: string) {
    // ❌ 直接連線，未清空舊狀態
    const es = new EventSourcePolyfill(url, options);
```

### 9. 斷線清理

**規則**：`disconnect()` 必須清理所有資源。

```typescript
function disconnect() {
    console.log("🔌 Disconnecting from SSE");

    // 清除重連 timeout
    if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
    }

    // 關閉連線
    if (eventSource) {
        eventSource.close();
        eventSource = null;
    }

    // 重置狀態
    isConnected.value = false;
    isReconnecting.value = false;
    reconnectAttempts = 0;
}
```

---

## 後端實作規範 (Backend)

### 1. SSE Headers 設置

```typescript
export const getMySSEStream = async (req: Request, res: Response) => {
    // 設置 SSE Headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders();
};
```

### 2. 心跳機制

**規則**：每 30 秒發送一次心跳，保持連線活躍。

```typescript
const heartbeatInterval = setInterval(() => {
    res.write(`:heartbeat\n\n`); // SSE 註釋格式
}, 30000); // 30 秒
```

### 3. 初始狀態發送

```typescript
// 發送初始狀態
res.write(
    `data: ${JSON.stringify({
        type: "initial",
        // ... 初始數據
    })}\n\n`
);
```

### 4. EventEmitter 監聽

```typescript
const listener = (data: any) => {
    // 過濾邏輯（如需要）
    if (shouldSendToThisClient(data)) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    }
};

statusEmitter.on("event:name", listener);
```

### 5. 清理邏輯

**規則**：必須在連線關閉時清理所有資源。

```typescript
req.on("close", () => {
    console.log(`🔌 Client disconnected from SSE stream`);
    statusEmitter.off("event:name", listener);
    clearInterval(heartbeatInterval);
});
```

### 6. 錯誤處理

```typescript
try {
    // SSE 邏輯
} catch (error) {
    console.error("Failed to setup SSE stream:", error);
    clearInterval(heartbeatInterval);
    res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to setup stream" })}\n\n`);
    res.end();
}
```

---

## UI 狀態指示器

**規則**：必須提供清晰的連線狀態反饋。

```vue
<Tag v-if="isConnected" value="即時更新" severity="success" icon="pi pi-check-circle" />
<Tag v-else-if="isReconnecting" value="重新連線中..." severity="warn" icon="pi pi-spin pi-spinner" />
<Tag v-else-if="hasActiveRequests" value="連線中斷" severity="danger" icon="pi pi-times-circle" />
<Tag v-else value="已自動斷線" severity="secondary" icon="pi pi-pause-circle" v-tooltip.top="'無進行中的分析，已自動斷開以節省資源'" />
```

---

## 實作檢查清單

### 前端 Composable

-   [ ] 使用 `EventSourcePolyfill` 而非原生 `EventSource`
-   [ ] 連線前檢查 Token 是否存在
-   [ ] 使用局部變數設置事件處理器
-   [ ] 實作自動重連邏輯（指數退避）
-   [ ] 在重連前檢查是否有必要（有 active 請求/狀態）
-   [ ] 實作 `disconnect()` 清理所有資源
-   [ ] 導出 `isConnected`, `isReconnecting`, `error` 狀態
-   [ ] 不在 Composable 中使用 `onUnmounted`

### 前端 Component

-   [ ] 在 `onMounted` 中調用 `connect()`
-   [ ] 在 `onUnmounted` 或 `onBeforeRouteLeave` 中調用 `disconnect()` 或 `reset()`
-   [ ] 提供 UI 狀態指示器
-   [ ] 實作自動重連 watcher（如需要）

### 後端 Controller

-   [ ] 設置正確的 SSE Headers
-   [ ] 實作 30 秒心跳機制
-   [ ] 發送初始狀態
-   [ ] 監聽 `req.on("close")` 並清理資源
-   [ ] 清理 `setInterval` 和 EventEmitter listeners
-   [ ] 實作錯誤處理

---

## 常見錯誤模式

### ❌ 錯誤 1：未檢查 Token

```typescript
// 問題：Token 為 null 時仍嘗試連線
function connect() {
    const es = new EventSourcePolyfill(url, {
        headers: {
            Authorization: `Bearer ${authStore.token}`, // token 可能是 null!
        },
    });
}
```

### ❌ 錯誤 2：無條件重連

```typescript
// 問題：即使沒有進行中的請求也重連，浪費資源
es.onerror = () => {
    setTimeout(() => connect(), 2000); // ❌ 無條件重連
};
```

### ❌ 錯誤 3：未清理資源

```typescript
// 問題：reconnectTimeout 未清除，可能導致 memory leak
function disconnect() {
    if (eventSource) {
        eventSource.close();
    }
    // ❌ 忘記清除 reconnectTimeout
}
```

### ❌ 錯誤 4：狀態未重置

```typescript
// 問題：切換請求時未清空舊狀態，可能顯示錯誤數據
function connectSSE(newRequestId: string) {
    // ❌ 直接連線，未清空舊狀態
    const es = new EventSourcePolyfill(url, options);
}
```

---

## 參考實作

-   **列表型 SSE**：`client/src/composables/useListStream.ts`
-   **詳情型 SSE**：`client/src/composables/useDetailStream.ts`
-   **後端實作**：`server/src/controllers/sseController.ts`

---

## 記住

**Token 驗證 → EventSourcePolyfill → 智能重連 → 資源清理**

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-09 | 初始版本 | -    |
