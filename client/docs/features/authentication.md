# 前端認證系統

## 概述

前端認證系統基於 Pinia Store 管理認證狀態,使用 JWT Token 進行 API 認證,並透過 Vue Router 守衛保護需要認證的路由。

## 核心組件

### authStore

**位置**: `client/src/stores/authStore.ts`

**狀態**:

-   `user`: 目前使用者資訊
-   `token`: JWT Token
-   `isLoading`: 載入狀態
-   `error`: 錯誤訊息

**計算屬性**:

-   `isAuthenticated`: 是否已認證
-   `isAdmin`: 是否為管理員
-   `isEmailVerified`: Email 是否已驗證

**方法**:

-   `login(credentials)`: 登入
-   `register(data)`: 註冊
-   `logout()`: 登出
-   `fetchCurrentUser()`: 取得目前使用者資訊

## 登入流程

```typescript
// client/src/views/LoginPage.vue

const authStore = useAuthStore();

const handleLogin = async () => {
    try {
        await authStore.login({
            identifier: email.value,
            password: password.value,
        });

        router.push("/");
    } catch (error) {
        // 錯誤處理
    }
};
```

## Token 管理

Token 儲存在 localStorage:

```typescript
// 儲存
localStorage.setItem("authToken", token);

// 讀取
const token = localStorage.getItem("authToken");

// 刪除
localStorage.removeItem("authToken");
```

## 路由守衛

```typescript
// client/src/router/index.ts

router.beforeEach((to, from, next) => {
    const authStore = useAuthStore();

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        next("/login");
    } else {
        next();
    }
});
```

## Axios 攔截器

自動在請求中加入 Token:

```typescript
// client/src/utils/axiosInstance.ts

axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem("authToken");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
```

相關文檔: [認證 API](../api/backend-api.md#認證-api)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
