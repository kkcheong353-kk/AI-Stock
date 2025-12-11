# 認證功能使用規範（前端）

本文檔說明如何在前端正確使用認證功能，包括 authStore 和 useAuth 的使用方式。

---

## 概述

認證功能包含兩個主要部分：

-   **authStore** (Pinia Store) - 核心認證狀態管理（登入、註冊、登出）
-   **useAuth** (Composable) - 輔助功能（email 驗證、密碼重置、個人資料更新）

---

## authStore 使用

### 匯入和初始化

```typescript
import { useAuthStore } from "@/stores/authStore";

const authStore = useAuthStore();
```

### 狀態

| 狀態              | 類型             | 說明                         |
| ----------------- | ---------------- | ---------------------------- |
| `user`            | `User \| null`   | 當前使用者資訊               |
| `token`           | `string \| null` | JWT token                    |
| `isLoading`       | `boolean`        | 載入狀態                     |
| `error`           | `string \| null` | 錯誤訊息                     |
| `isAuthenticated` | `boolean`        | 是否已登入（computed）       |
| `isAdmin`         | `boolean`        | 是否為管理員（computed）     |
| `isEmailVerified` | `boolean`        | Email 是否已驗證（computed） |

### 方法

#### 登入

```typescript
async function handleLogin() {
    try {
        await authStore.login({
            username: "user@example.com", // 支援 email 或 username
            password: "password123",
        });
        router.push("/dashboard");
    } catch (error) {
        // 錯誤已在 authStore.error 中
    }
}
```

#### 註冊

```typescript
async function handleRegister() {
    try {
        await authStore.register({
            username: "newuser",
            email: "user@example.com",
            password: "password123",
            displayName: "New User",
            tel: "0912345678", // 可選
        });
        // 註冊成功，引導使用者驗證 email
        router.push("/verify-email-notice");
    } catch (error) {
        // 處理錯誤
    }
}
```

#### 登出

```typescript
function handleLogout() {
    authStore.logout();
    router.push("/login");
}
```

#### 取得當前使用者

```typescript
// 在 App.vue 或需要的地方
onMounted(async () => {
    if (authStore.isAuthenticated) {
        await authStore.fetchCurrentUser();
    }
});
```

---

## useAuth 使用

### 匯入和初始化

```typescript
import { useAuth } from "@/composables/useAuth";

const { isLoading, error, verifyEmail, resendVerificationEmail, forgotPassword, resetPassword, updateProfile } = useAuth();
```

### Email 驗證

```typescript
// 在 VerifyEmailPage.vue
const route = useRoute();

onMounted(async () => {
    const token = route.params.token as string;
    try {
        await verifyEmail(token);
        toast.success("Email 驗證成功");
        router.push("/login");
    } catch (error) {
        handleError(error, { defaultTitle: "驗證失敗" });
    }
});
```

### 重新發送驗證信

```typescript
async function handleResend() {
    try {
        await resendVerificationEmail();
        toast.success("驗證信已發送", "請檢查您的信箱");
    } catch (error) {
        handleError(error, { defaultTitle: "發送失敗" });
    }
}
```

### 忘記密碼

```typescript
async function handleForgotPassword() {
    try {
        await forgotPassword(email.value);
        toast.success("重置連結已發送", "請檢查您的信箱");
    } catch (error) {
        handleError(error, { defaultTitle: "請求失敗" });
    }
}
```

### 重置密碼

```typescript
const route = useRoute();

async function handleResetPassword() {
    const token = route.params.token as string;
    try {
        await resetPassword(token, newPassword.value);
        toast.success("密碼重置成功");
        router.push("/login");
    } catch (error) {
        handleError(error, { defaultTitle: "重置失敗" });
    }
}
```

### 更新個人資料

```typescript
async function handleUpdateProfile() {
    try {
        await updateProfile({
            displayName: form.displayName,
            tel: form.tel,
        });
        // 重新載入使用者資料
        await authStore.fetchCurrentUser();
        toast.success("個人資料已更新");
    } catch (error) {
        handleError(error, { defaultTitle: "更新失敗" });
    }
}
```

---

## 完整範例

### 登入頁面

```vue
<template>
    <div class="login-page">
        <form @submit.prevent="handleLogin">
            <input v-model="form.username" placeholder="Email or Username" />
            <input v-model="form.password" type="password" placeholder="Password" />

            <div v-if="authStore.error" class="error">
                {{ authStore.error }}
            </div>

            <button type="submit" :disabled="authStore.isLoading">
                {{ authStore.isLoading ? "Logging in..." : "Login" }}
            </button>
        </form>
    </div>
</template>

<script setup lang="ts">
import { reactive } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/authStore";

const router = useRouter();
const authStore = useAuthStore();

const form = reactive({
    username: "",
    password: "",
});

async function handleLogin() {
    try {
        await authStore.login(form);
        router.push("/dashboard");
    } catch (error) {
        // 錯誤已在 authStore.error 中顯示
    }
}
</script>
```

### 個人資料頁面

```vue
<template>
    <div class="profile-page">
        <div class="user-info">
            <h2>{{ authStore.user?.displayName }}</h2>
            <p>{{ authStore.user?.email }}</p>
            <span :class="{ verified: authStore.isEmailVerified }">
                {{ authStore.isEmailVerified ? "Verified" : "Unverified" }}
            </span>

            <button v-if="!authStore.isEmailVerified" @click="handleResend">Resend Verification Email</button>
        </div>

        <form @submit.prevent="handleUpdate">
            <input v-model="form.displayName" placeholder="Display Name" />
            <input v-model="form.tel" placeholder="Phone" />
            <button type="submit" :disabled="isLoading">Update</button>
        </form>
    </div>
</template>

<script setup lang="ts">
import { reactive, onMounted } from "vue";
import { useAuthStore } from "@/stores/authStore";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { useErrorHandler } from "@/composables/useErrorHandler";

const authStore = useAuthStore();
const { isLoading, updateProfile, resendVerificationEmail } = useAuth();
const toast = useToast();
const { handleError } = useErrorHandler();

const form = reactive({
    displayName: "",
    tel: "",
});

onMounted(() => {
    if (authStore.user) {
        form.displayName = authStore.user.displayName || "";
        form.tel = authStore.user.tel || "";
    }
});

async function handleUpdate() {
    try {
        await updateProfile(form);
        await authStore.fetchCurrentUser();
        toast.success("個人資料已更新");
    } catch (error) {
        handleError(error, { defaultTitle: "更新失敗" });
    }
}

async function handleResend() {
    try {
        await resendVerificationEmail();
        toast.success("驗證信已發送");
    } catch (error) {
        handleError(error, { defaultTitle: "發送失敗" });
    }
}
</script>
```

---

## 最佳實踐

### ✅ 正確範例

```typescript
// 1. 使用 authStore 進行登入/註冊
await authStore.login(credentials);
await authStore.register(data);

// 2. 使用 useAuth 進行輔助操作
await verifyEmail(token);
await updateProfile(data);

// 3. 檢查認證狀態
if (authStore.isAuthenticated) {
    // 已登入
}

// 4. 在 App.vue 初始化時載入使用者
if (authStore.isAuthenticated) {
    await authStore.fetchCurrentUser();
}
```

### ❌ 錯誤範例

```typescript
// ❌ 不要手動操作 localStorage
localStorage.setItem("authToken", token);

// ❌ 不要手動設定 user
authStore.user = userData;

// ❌ 不要忘記處理錯誤
await authStore.login(credentials); // 沒有 try-catch

// ❌ 不要在多個地方重複載入使用者
// 應該只在 App.vue 載入一次
```

---

## 注意事項

> [!WARNING]
>
> -   **Token 安全**：Token 儲存在 localStorage，生產環境建議使用 HttpOnly Cookie
> -   **401 處理**：Axios interceptor 會自動處理 401 並登出
> -   **Email 驗證**：註冊後需要驗證 email 才能使用完整功能

> [!TIP]
>
> -   使用 `authStore.isAuthenticated` 檢查登入狀態
> -   使用 `authStore.isAdmin` 檢查管理員權限
> -   登入後記得呼叫 `fetchCurrentUser()` 載入完整使用者資訊

---

## 相關文檔

-   [安裝認證功能 Workflow](../../workflows/add-auth-frontend.md)
-   [後端認證 API](../../workflows/add-auth-backend.md)
-   [錯誤處理規範](./error-handling.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
