# 後端 API 使用說明

## API 基礎配置

**Base URL**: `http://localhost:3000/api`

**Axios 實例**: `client/src/utils/axiosInstance.ts`

## 請求攔截器

自動加入 JWT Token:

```typescript
axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem("authToken");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
```

## 回應攔截器

處理錯誤和 Token 過期:

```typescript
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token 過期,登出
            const authStore = useAuthStore();
            authStore.logout();
            router.push("/login");
        }
        return Promise.reject(error);
    }
);
```

## API 端點

詳細端點說明請參考:

-   [認證 API](../../server/docs/api/authentication.md)
-   [分析 API](../../server/docs/api/analysis.md)
-   [股票搜尋 API](../../server/docs/api/stock-search.md)
-   [配置 API](../../server/docs/api/config.md)

相關文檔: [API 端點總覽](../../server/docs/api/endpoints.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
