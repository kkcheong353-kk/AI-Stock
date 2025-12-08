# 路由系統

## 路由配置

**位置**: `client/src/router/index.ts`

## 路由守衛

```typescript
router.beforeEach((to, from, next) => {
    const authStore = useAuthStore();

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        next("/login");
    } else {
        next();
    }
});
```

## 主要路由

-   `/`: 首頁
-   `/login`: 登入頁
-   `/register`: 註冊頁
-   `/analysis`: 分析頁
-   `/history`: 歷史記錄
-   `/settings`: 設定頁

相關文檔: [認證系統](../features/authentication.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
