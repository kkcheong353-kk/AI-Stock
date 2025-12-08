# 實時更新功能

## 功能概述

實時更新功能透過 Server-Sent Events (SSE) 技術,讓用戶能夠即時看到分析請求的狀態變化和進度更新,無需手動刷新頁面。

## 使用場景

### 1. 歷史記錄頁面 (History Page)

**功能**: 查看所有分析請求的即時狀態

**使用者體驗**:

-   自動顯示新的分析請求
-   即時更新請求狀態 (pending → processing → completed)
-   顯示分析進度百分比
-   無進行中請求時自動斷線 (節省資源)

**權限**:

-   **一般用戶**: 只看到自己的請求
-   **管理員**: 看到所有用戶的請求

### 2. 分析詳情頁面 (Analysis Detail Page)

**功能**: 查看單一分析請求的詳細進度

**使用者體驗**:

-   即時顯示 Workflow 各步驟的狀態
-   顯示每個步驟的分析報告
-   顯示總耗時和 Token 使用量
-   分析完成後自動停止連線

## 前端使用

### 在 HistoryPage 中使用

```typescript
// client/src/views/HistoryPage.vue
import { onMounted, onUnmounted } from "vue";
import { useUserRequestsStream } from "@/composables/useUserRequestsStream";

const { connect, disconnect, isConnected, isReconnecting, error } = useUserRequestsStream();

onMounted(() => {
    connect(); // 建立 SSE 連線
});

onUnmounted(() => {
    disconnect(); // 清理連線
});
```

### 在 AnalysisDetailPage 中使用

```typescript
// client/src/views/AnalysisDetailPage.vue
import { onMounted, onBeforeRouteLeave } from "vue";
import { useWorkflow } from "@/composables/useWorkflow";

const { connectSSE, reset, workflow, analysisMetaInfo, loading, status } = useWorkflow();

onMounted(() => {
    const requestId = route.params.id as string;
    connectSSE(requestId); // 建立 SSE 連線
});

onBeforeRouteLeave(() => {
    reset(); // 清理狀態和連線
});
```

### UI 狀態指示器

```vue
<template>
    <!-- 連線狀態標籤 -->
    <Tag v-if="isConnected" value="即時更新" severity="success" icon="pi pi-check-circle" />

    <Tag v-else-if="isReconnecting" value="重新連線中..." severity="warn" icon="pi pi-spin pi-spinner" />

    <Tag v-else-if="hasActiveRequests" value="連線中斷" severity="danger" icon="pi pi-times-circle" />

    <Tag v-else value="已自動斷線" severity="secondary" icon="pi pi-pause-circle" v-tooltip.top="'無進行中的分析，已自動斷開以節省資源'" />
</template>
```

## 後端 API

### GET /api/analysis/events/user

**描述**: 訂閱用戶分析請求的實時更新

**認證**: 需要 JWT Token (透過 Authorization Header)

**權限**:

-   一般用戶: 只接收自己的請求更新
-   管理員: 接收所有用戶的請求更新

**回應格式** (SSE):

```typescript
// Initial 事件 - 初始狀態
data: {
    "type": "initial",
    "requests": [
        {
            "requestId": "req_123",
            "userId": "user_456",
            "ticker": "AAPL",
            "status": "processing",
            "progress": 45,
            // ...
        }
    ]
}

// Update 事件 - 狀態更新
data: {
    "type": "update",
    "requestId": "req_123",
    "status": "completed",
    "progress": 100,
    "proposal": "BUY",
    "riskLevel": 3
}
```

### GET /api/analysis/events/:requestId

**描述**: 訂閱特定分析請求的 Workflow 更新

**認證**: 需要 JWT Token

**回應格式** (SSE):

```typescript
// Initial 事件
data: {
    "type": "initial",
    "requestId": "req_123",
    "status": "processing",
    "workflow": [
        {
            "id": "step_1",
            "name": "基本面分析",
            "status": "completed",
            "report": { /* ... */ }
        }
    ],
    "ticker": "AAPL",
    "tradingDateStr": "2024-12-08"
}

// Update 事件 - Step 更新
data: {
    "type": "update",
    "status": "processing",
    "stepUpdate": {
        "stepId": "step_2",
        "stepStatus": "completed",
        "report": { /* ... */ }
    }
}

// Finish 事件 - 完成
data: {
    "type": "finish",
    "status": "completed",
    "proposal": "BUY",
    "riskLevel": 3,
    "tokenUsage": 15000,
    "duration": 45000
}
```

## 配置選項

### useUserRequestsStream

| 選項                   | 類型   | 預設值 | 說明              |
| ---------------------- | ------ | ------ | ----------------- |
| MAX_RECONNECT_ATTEMPTS | number | 5      | 最大重連次數      |
| BASE_RECONNECT_DELAY   | number | 1000   | 基礎重連延遲 (ms) |
| heartbeatTimeout       | number | 45000  | 心跳超時時間 (ms) |

### useWorkflow

| 選項                   | 類型   | 預設值 | 說明              |
| ---------------------- | ------ | ------ | ----------------- |
| MAX_RECONNECT_ATTEMPTS | number | 3      | 最大重連次數      |
| heartbeatTimeout       | number | 45000  | 心跳超時時間 (ms) |

## 自動化行為

### 自動斷線

**觸發條件**:

-   收到 SSE 訊息後
-   檢查到沒有進行中的請求 (status 不是 pending 或 processing)

**效益**:

-   減少伺服器連線數
-   降低客戶端資源使用

### 自動重連

**觸發條件**:

-   SSE 連線中斷 (網路問題、伺服器重啟等)
-   仍有進行中的請求或分析

**重連策略**:

-   指數退避: 1s → 2s → 4s → 8s → 16s
-   達到最大次數後停止

**不重連的情況**:

-   沒有進行中的請求
-   分析已完成或失敗
-   達到最大重連次數

### 自動重連 (Component 層)

**觸發條件** (僅 HistoryPage):

-   檢測到有新的進行中請求
-   當前未連線

**實作**:

```typescript
watch(
    requests,
    (newRequests) => {
        const hasActive = newRequests.some((r) => ["pending", "processing"].includes(r.status));
        if (hasActive && !isConnected.value) {
            connect(); // 自動重連
        }
    },
    { deep: true }
);
```

## 注意事項

### 1. Token 過期

如果 JWT Token 過期,SSE 連線會失敗 (401 Unauthorized)。用戶需要重新登入。

### 2. 瀏覽器限制

瀏覽器對同一域名的 SSE 連線數有限制 (通常 6 個)。避免在同一頁面建立多個 SSE 連線。

### 3. 網路穩定性

在不穩定的網路環境下,可能會頻繁觸發重連。自動重連機制會處理這種情況。

### 4. 管理員權限

管理員在 History 頁面會看到所有用戶的請求更新,數據量可能較大。

### 5. 記憶體管理

確保在 Component unmount 時調用 `disconnect()` 或 `reset()`,避免記憶體洩漏。

## 故障排除

### 連線無法建立

**可能原因**:

1. Token 不存在或過期
2. 後端服務未啟動
3. CORS 設定問題

**解決方法**:

1. 檢查 `authStore.token` 是否存在
2. 確認後端服務正常運行
3. 檢查瀏覽器 Console 的錯誤訊息

### 連線頻繁中斷

**可能原因**:

1. 網路不穩定
2. 後端服務重啟
3. 心跳超時

**解決方法**:

1. 檢查網路連線
2. 查看後端日誌
3. 調整 `heartbeatTimeout` 設定

### 無法收到更新

**可能原因**:

1. 後端未正確發送 SSE 事件
2. 前端未正確處理訊息
3. 權限問題 (一般用戶看不到其他人的請求)

**解決方法**:

1. 檢查後端日誌
2. 檢查瀏覽器 Network 面板的 EventStream
3. 確認用戶權限

## 相關文檔

-   [SSE 連線管理架構](../architecture/sse-connection-management.md)
-   [後端 SSE 實作](../../../server/docs/features/realtime-updates.md)
-   [SSE 實作指南](../../../.agent/instructions/sse-implementation.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
