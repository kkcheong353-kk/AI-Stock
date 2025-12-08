# 狀態管理

## Pinia Stores

### authStore

-   認證狀態管理
-   Token 管理
-   使用者資訊

### analysisStore

-   分析請求管理
-   報告資料管理

### configStore

-   配置管理
-   API Key 管理

## 狀態持久化

使用 localStorage 持久化 Token:

```typescript
localStorage.setItem("authToken", token);
```

相關文檔: [認證系統](../features/authentication.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
