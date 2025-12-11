---
description: 設置前端專案（Vue 3 + TypeScript + Tailwind CSS v4 + PrimeVue v4）
---

# 設置前端專案 (Setup Client Project)

## 概述

本工作流程用於創建完整的 Vue 3 前端專案，包含所有必要的依賴和配置。

**技術棧**：

-   Vue 3 + TypeScript
-   Vite
-   Tailwind CSS v4
-   PrimeVue v4
-   Vue Router + Pinia
-   vue-i18n
-   PrimeVueResolver（自動導入組件）

---

## 📋 執行步驟

### 0. 準備專案名稱

> [!NOTE]
> Vite 在創建專案時會詢問專案名稱（Project name）。
> 此名稱將用於 `package.json` 的 `name` 欄位。
>
> 建議使用 kebab-case 格式（例如：`my-app`、`pos-client`）。

### 1. 使用 Vite 創建專案

```powershell
# 使用 Vite 創建 Vue 3 + TypeScript 專案
npm create vite@latest client -- --template vue-ts

# 進入專案目錄
cd client
```

### 2. 安裝核心依賴

```powershell
# 安裝核心依賴
npm install vue-router@4 pinia primevue@4 primeicons vue-i18n@9 axios

# 安裝開發依賴
npm install -D tailwindcss@4 postcss autoprefixer
npm install -D unplugin-vue-components unplugin-auto-import
npm install -D @types/node
```

### 3. 配置 Vite

創建/修改 `vite.config.ts`：

```typescript
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";
import Components from "unplugin-vue-components/vite";
import AutoImport from "unplugin-auto-import/vite";
import { PrimeVueResolver } from "unplugin-vue-components/resolvers";

export default defineConfig({
    plugins: [
        vue(),
        Components({
            resolvers: [
                PrimeVueResolver(), // 自動導入 PrimeVue 組件
            ],
        }),
        AutoImport({
            imports: ["vue", "vue-router", "pinia"],
            dts: "src/auto-imports.d.ts",
        }),
    ],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
});
```

### 4. 配置 TypeScript

修改 `tsconfig.json`：

```json
{
    "compilerOptions": {
        "target": "ES2020",
        "useDefineForClassFields": true,
        "module": "ESNext",
        "lib": ["ES2020", "DOM", "DOM.Iterable"],
        "skipLibCheck": true,

        /* Bundler mode */
        "moduleResolution": "bundler",
        "allowImportingTsExtensions": true,
        "resolveJsonModule": true,
        "isolatedModules": true,
        "noEmit": true,
        "jsx": "preserve",

        /* Linting */
        "strict": true,
        "noUnusedLocals": true,
        "noUnusedParameters": true,
        "noFallthroughCasesInSwitch": true,

        /* Path alias */
        "baseUrl": ".",
        "paths": {
            "@/*": ["./src/*"]
        }
    },
    "include": ["src/**/*.ts", "src/**/*.d.ts", "src/**/*.tsx", "src/**/*.vue"],
    "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 5. 配置 Tailwind CSS v4

創建 `src/assets/main.css`：

```css
@import "tailwindcss";

/* 定義 dark variant 使用 .dark class */
@custom-variant dark (&:where(.dark, .dark *));

/* 全域樣式 */
body {
    margin: 0;
    font-family: Inter, system-ui, Avenir, Helvetica, Arial, sans-serif;
}
```

### 6. 創建目錄結構

```powershell
# 創建標準目錄結構
New-Item -ItemType Directory -Path "src\components" -Force
New-Item -ItemType Directory -Path "src\views" -Force
New-Item -ItemType Directory -Path "src\composables" -Force
New-Item -ItemType Directory -Path "src\stores" -Force
New-Item -ItemType Directory -Path "src\router" -Force
New-Item -ItemType Directory -Path "src\i18n" -Force
New-Item -ItemType Directory -Path "src\i18n\locales" -Force
New-Item -ItemType Directory -Path "src\types" -Force
New-Item -ItemType Directory -Path "src\utils" -Force
New-Item -ItemType Directory -Path "src\config" -Force
```

### 7. 設置 i18n

創建 `src/i18n/index.ts`：

```typescript
import { createI18n } from "vue-i18n";
import zhTW from "./locales/zh-TW";
import en from "./locales/en";

export const i18n = createI18n({
    legacy: false,
    locale: "zh-TW",
    fallbackLocale: "en",
    messages: {
        "zh-TW": zhTW,
        en: en,
    },
});
```

創建 `src/i18n/locales/zh-TW.ts`：

```typescript
export default {
    common: {
        confirm: "確認",
        cancel: "取消",
        save: "儲存",
        delete: "刪除",
        edit: "編輯",
        search: "搜尋",
    },
    errors: {
        network: "網路錯誤",
        unknown: "未知錯誤",
    },
};
```

創建 `src/i18n/locales/en.ts`：

```typescript
export default {
    common: {
        confirm: "Confirm",
        cancel: "Cancel",
        save: "Save",
        delete: "Delete",
        edit: "Edit",
        search: "Search",
    },
    errors: {
        network: "Network Error",
        unknown: "Unknown Error",
    },
};
```

### 8. 設置 Router

創建 `src/router/index.ts`：

```typescript
import { createRouter, createWebHistory } from "vue-router";
import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
    {
        path: "/",
        name: "Home",
        component: () => import("@/views/HomePage.vue"),
    },
];

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
});
```

### 9. 設置 Pinia

創建 `src/stores/index.ts`：

```typescript
import { createPinia } from "pinia";

export const pinia = createPinia();
```

### 10. 設置 Axios

> 💡 **參考規範**：[API 開發規範](../standards/api/development.md)

創建 `src/utils/axiosInstance.ts`：

```typescript
import axios from "axios";

// 創建 axios 實例
const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000",
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

// 請求攔截器
axiosInstance.interceptors.request.use(
    (config) => {
        // 自動附加 JWT Token
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 回應攔截器
axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // 統一錯誤處理
        if (error.response) {
            const { status } = error.response;

            // 401 自動登出
            if (status === 401) {
                localStorage.removeItem("token");
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
```

創建 `src/config/api.ts`（API 端點配置）：

```typescript
export const API_ENDPOINTS = {
    // 認證相關
    AUTH: {
        LOGIN: "/api/auth/login",
        LOGOUT: "/api/auth/logout",
        REGISTER: "/api/auth/register",
    },
    // 使用者相關
    USERS: {
        ME: "/api/users/me",
        LIST: "/api/users",
    },
} as const;
```

### 11. 設置 PrimeVue

修改 `src/main.ts`：

```typescript
import { createApp } from "vue";
import "./assets/main.css";
import App from "./App.vue";
import { router } from "./router";
import { pinia } from "./stores";
import { i18n } from "./i18n";
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura";

const app = createApp(App);

app.use(router);
app.use(pinia);
app.use(i18n);
app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            prefix: "p",
            darkModeSelector: ".dark", // 配合 Tailwind dark mode
            cssLayer: false,
        },
    },
});

app.mount("#app");
```

### 12. 創建基本組件

創建 `src/views/HomePage.vue`：

```vue
<template>
    <div class="min-h-screen bg-white dark:bg-gray-900 p-8">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">
            {{ t("common.welcome") }}
        </h1>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";

const { t } = useI18n();
</script>
```

### 13. 更新 package.json scripts

```json
{
    "scripts": {
        "dev": "vite",
        "build": "vue-tsc && vite build",
        "preview": "vite preview",
        "type-check": "vue-tsc --noEmit"
    }
}
```

### 14. 創建環境變數模板

創建 `.env.example`：

```env
VITE_API_BASE_URL=http://localhost:3000
```

創建 `.env.local`：

```env
VITE_API_BASE_URL=http://localhost:3000
```

---

## ✅ 檢查清單

完成後確認：

-   [ ] Vite 專案已創建
-   [ ] 所有依賴已安裝
-   [ ] Vite 配置已完成（包含 PrimeVueResolver）
-   [ ] TypeScript 配置已完成
-   [ ] Tailwind CSS v4 已配置
-   [ ] 目錄結構已建立
-   [ ] i18n 已設置
-   [ ] Router 已設置
-   [ ] Pinia 已設置
-   [ ] **Axios 已配置** ✅
-   [ ] **API 端點配置已創建** ✅
-   [ ] PrimeVue 已設置
-   [ ] 基本組件已創建
-   [ ] 環境變數模板已創建

---

## 🧪 測試

```powershell
# 啟動開發伺服器
npm run dev

# 類型檢查
npm run type-check

# 建置生產版本
npm run build
```

---

## 📚 相關文檔

-   [Tailwind CSS 規範](../standards/frontend/tailwindcss.md)
-   [錯誤處理規範](../standards/frontend/error-handling.md)
-   [深色模式實作](../standards/frontend/dark-mode.md)
-   [API 開發規範](../standards/api/development.md) ✅

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
