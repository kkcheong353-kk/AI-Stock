# 資料流

## API 呼叫流程

```
Component → Composable/Store → Axios → Backend API → Response → Store → Component
```

## 狀態更新流程

```
User Action → Store Method → API Call → Update State → UI Update
```

## SSE 資料流

```
Backend SSE → useWorkflow/useUserRequestsStream → Store → Component → UI Update
```

相關文檔: [狀態管理](./state-management.md), [實時更新](../features/realtime-updates.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
