---
description: 在新專案中安裝認證功能（前端）
---

# 安裝認證功能 Workflow（前端）

此 workflow 用於在新的 Vue 3 專案中安裝完整的認證功能，包括登入、註冊、email 驗證、密碼重置等。

---

## 前置條件

-   Vue 3 + TypeScript
-   Pinia（狀態管理）
-   Vue Router
-   Axios
-   已安裝 `useToast` 和 `useErrorHandler`

---

## 步驟

### 1. 安裝依賴

```powershell
pnpm add pinia axios vue-router
```

### 2. 複製檔案

#### 2.1 複製 Store

```powershell
New-Item -ItemType Directory -Force -Path "client/src/stores"
Copy-Item ".agent/templates/stores/authStore.ts" "client/src/stores/"
```

#### 2.2 複製 Composable

```powershell
Copy-Item ".agent/templates/composables/useAuth.ts" "client/src/composables/"
```

#### 2.3 建立類型定義

建立 `client/src/types/auth.ts`：

```typescript
export interface User {
    _id: string;
    username: string;
    email: string;
    displayName: string;
    role: "user" | "admin";
    tel?: string;
    isEmailVerified: boolean;
}

export interface LoginCredentials {
    username: string;
    password: string;
}

export interface RegisterData {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    tel?: string;
}

export interface AuthResponse {
    success: boolean;
    message?: string;
    error?: string;
    data?: {
        token?: string;
        user?: User;
        userId?: string;
    };
}
```

### 3. 設定 API Endpoints

在 `client/src/config/api.ts` 中加入：

```typescript
export const API_ENDPOINTS = {
    // Auth
    AUTH_LOGIN: "/api/auth/login",
    AUTH_REGISTER: "/api/auth/register",
    AUTH_ME: "/api/auth/me",
    AUTH_VERIFY_EMAIL: (token: string) => `/api/auth/verify-email/${token}`,
    AUTH_RESEND_VERIFICATION: "/api/auth/resend-verification",
    AUTH_FORGOT_PASSWORD: "/api/auth/forgot-password",
    AUTH_RESET_PASSWORD: (token: string) => `/api/auth/reset-password/${token}`,
    AUTH_PROFILE: "/api/auth/profile",
};
```

### 4. 設定 Axios Interceptor

建立 `client/src/utils/axiosInstance.ts`：

```typescript
import axios from "axios";
import { useAuthStore } from "@/stores/authStore";

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000",
    timeout: 30000,
});

// Request interceptor - 自動附加 token
axiosInstance.interceptors.request.use(
    (config) => {
        const authStore = useAuthStore();
        if (authStore.token) {
            config.headers.Authorization = `Bearer ${authStore.token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor - 處理 401
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const authStore = useAuthStore();
            authStore.logout();
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
```

### 5. 設定 Router Guards

在 `client/src/router/index.ts` 中加入：

```typescript
import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/authStore";

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: "/login",
            component: () => import("@/views/LoginPage.vue"),
            meta: { guestOnly: true },
        },
        {
            path: "/register",
            component: () => import("@/views/RegisterPage.vue"),
            meta: { guestOnly: true },
        },
        {
            path: "/dashboard",
            component: () => import("@/views/Dashboard.vue"),
            meta: { requiresAuth: true },
        },
    ],
});

router.beforeEach((to, from, next) => {
    const authStore = useAuthStore();

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        next("/login");
    } else if (to.meta.guestOnly && authStore.isAuthenticated) {
        next("/dashboard");
    } else {
        next();
    }
});

export default router;
```

### 6. 在 App.vue 中初始化

```vue
<script setup lang="ts">
import { onMounted } from "vue";
import { useAuthStore } from "@/stores/authStore";

const authStore = useAuthStore();

onMounted(async () => {
    if (authStore.isAuthenticated) {
        try {
            await authStore.fetchCurrentUser();
        } catch (error) {
            console.warn("Failed to fetch current user");
        }
    }
});
</script>
```

---

## 後端 API 要求

後端需要提供以下 API：

| 端點                              | 方法 | 說明           | 需要認證 |
| --------------------------------- | ---- | -------------- | -------- |
| `/api/auth/register`              | POST | 註冊           | ❌       |
| `/api/auth/login`                 | POST | 登入           | ❌       |
| `/api/auth/me`                    | GET  | 取得當前使用者 | ✅       |
| `/api/auth/verify-email/:token`   | GET  | 驗證 email     | ❌       |
| `/api/auth/resend-verification`   | POST | 重新發送驗證信 | ✅       |
| `/api/auth/forgot-password`       | POST | 忘記密碼       | ❌       |
| `/api/auth/reset-password/:token` | POST | 重置密碼       | ❌       |
| `/api/auth/profile`               | PUT  | 更新個人資料   | ✅       |

詳細的後端實作請參考後端 workflow。

---

## 使用範例

### 登入

```vue
<script setup lang="ts">
import { useAuthStore } from "@/stores/authStore";
import { useRouter } from "vue-router";

const authStore = useAuthStore();
const router = useRouter();

async function handleLogin() {
    try {
        await authStore.login({
            username: "user@example.com",
            password: "password123",
        });
        router.push("/dashboard");
    } catch (error) {
        // 錯誤已在 authStore 中處理
    }
}
</script>
```

### 註冊

```vue
<script setup lang="ts">
import { useAuthStore } from "@/stores/authStore";

const authStore = useAuthStore();

async function handleRegister() {
    try {
        await authStore.register({
            username: "newuser",
            email: "user@example.com",
            password: "password123",
            displayName: "New User",
        });
        // 顯示成功訊息，引導使用者驗證 email
    } catch (error) {
        // 處理錯誤
    }
}
</script>
```

---

## 注意事項

> [!IMPORTANT]
>
> -   **Token 儲存**：Token 儲存在 localStorage，請確保使用 HTTPS
> -   **401 處理**：Axios interceptor 會自動處理 401 錯誤並登出
> -   **Router Guards**：使用 `meta.requiresAuth` 保護需要認證的路由

> [!TIP]
>
> -   建議在生產環境使用 HttpOnly Cookie 儲存 token
> -   可以加入 refresh token 機制延長登入時效

---

## 相關文檔

-   [認證功能使用規範](../standards/frontend/authentication.md)
-   [後端認證 API 實作](./add-auth-backend.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
