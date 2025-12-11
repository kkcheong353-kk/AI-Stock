---
description: 在新專案中安裝主題切換和語言切換功能
---

# 安裝主題與語言切換功能 Workflow

此 workflow 用於在新的 Vue 3 專案中安裝主題切換（Light/Dark/System）和語言切換功能。

---

## 前置條件

確保專案已安裝以下依賴：

-   Vue 3
-   TypeScript
-   Tailwind CSS（已配置深色模式）
-   vue-i18n（語言切換功能需要）
-   @vueuse/core（主題切換功能需要）

---

## 步驟

### 1. 確認專案結構

確保專案有以下目錄結構：

```
client/
├── src/
│   ├── composables/
│   ├── types/
│   └── App.vue
```

### 2. 安裝依賴項

```powershell
# 安裝 @vueuse/core（主題切換需要）
pnpm add @vueuse/core

# 安裝 vue-i18n（語言切換需要）
pnpm add vue-i18n
```

### 3. 複製類型定義

從 `.agent/templates` 目錄複製類型定義：

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/types"

# 複製類型定義
Copy-Item ".agent/templates/types/ILocalSettings.ts" "client/src/types/"
```

如果 `client/src/types/config.ts` 已存在，可以手動將 `ILocalSettings` 介面加入該檔案：

```typescript
// 在 client/src/types/config.ts 中加入
export interface ILocalSettings {
    theme: "light" | "dark" | "system";
    language: "zh-TW" | "en-US";
}
```

### 4. 複製 Composables

從 `.agent/templates` 目錄複製 composables：

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/composables"

# 複製 composables
Copy-Item ".agent/templates/composables/useLocalSettings.ts" "client/src/composables/"
Copy-Item ".agent/templates/composables/useTheme.ts" "client/src/composables/"
Copy-Item ".agent/templates/composables/useLanguage.ts" "client/src/composables/"
```

> **注意**：這些檔案會從當前專案的 `.agent/templates` 目錄複製，確保你已經有這些模板檔案。

### 5. 設定 Tailwind CSS 深色模式

確保 `tailwind.config.js` 包含深色模式配置：

```javascript
export default {
    darkMode: "class", // 使用 class 模式
    // ...其他配置
};
```

### 6. 設定 vue-i18n

#### 6.1 建立 i18n 配置

建立 `client/src/i18n/index.ts`：

```typescript
import { createI18n } from "vue-i18n";
import zhTW from "./locales/zh-TW";
import enUS from "./locales/en-US";

const i18n = createI18n({
    legacy: false, // 使用 Composition API 模式
    locale: "zh-TW", // 預設語言
    fallbackLocale: "zh-TW",
    messages: {
        "zh-TW": zhTW,
        "en-US": enUS,
    },
});

export default i18n;
```

#### 6.2 建立語言檔案

建立 `client/src/i18n/locales/zh-TW.ts`：

```typescript
export default {
    // 你的繁體中文翻譯
    common: {
        confirm: "確認",
        cancel: "取消",
    },
};
```

建立 `client/src/i18n/locales/en-US.ts`：

```typescript
export default {
    // 你的英文翻譯
    common: {
        confirm: "Confirm",
        cancel: "Cancel",
    },
};
```

#### 6.3 在 main.ts 中註冊 i18n

```typescript
import { createApp } from "vue";
import App from "./App.vue";
import i18n from "./i18n";

const app = createApp(App);
app.use(i18n);
app.mount("#app");
```

### 7. 整合到 App.vue

修改 `client/src/App.vue`，加入初始化邏輯：

```vue
<script setup lang="ts">
import { onMounted } from "vue";
import { useTheme } from "@/composables/useTheme";
import { useLanguage } from "@/composables/useLanguage";

const { initTheme } = useTheme();
const { initLanguage } = useLanguage();

onMounted(() => {
    // 初始化主題和語言 (從 localStorage)
    initTheme();
    initLanguage();
});
</script>

<template>
    <div id="app">
        <router-view />
    </div>
</template>
```

### 8. 建立設定頁面（可選）

如果需要讓使用者切換主題和語言，可以建立一個設定頁面：

```vue
<template>
    <div class="p-4">
        <h1 class="text-2xl font-bold mb-4">設定</h1>

        <!-- 主題切換 -->
        <div class="mb-4">
            <label class="block mb-2">主題模式</label>
            <select v-model="localSettings.theme" class="border rounded px-3 py-2">
                <option value="light">淺色</option>
                <option value="dark">深色</option>
                <option value="system">系統預設</option>
            </select>
        </div>

        <!-- 語言切換 -->
        <div class="mb-4">
            <label class="block mb-2">語言</label>
            <select v-model="localSettings.language" class="border rounded px-3 py-2">
                <option value="zh-TW">繁體中文</option>
                <option value="en-US">English</option>
            </select>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useLocalSettings } from "@/composables/useLocalSettings";
import { useLanguage } from "@/composables/useLanguage";

const { settings: localSettings } = useLocalSettings();
const { changeLanguage } = useLanguage();

// 監聽語言變化
watch(
    () => localSettings.value.language,
    (newLanguage) => {
        changeLanguage(newLanguage);
    }
);
</script>
```

### 9. 驗證安裝

#### 9.1 測試主題切換

在瀏覽器控制台執行：

```javascript
// 切換到深色模式
localStorage.setItem("tradingAgent_localSettings", JSON.stringify({ theme: "dark", language: "zh-TW" }));
location.reload();

// 切換到淺色模式
localStorage.setItem("tradingAgent_localSettings", JSON.stringify({ theme: "light", language: "zh-TW" }));
location.reload();
```

檢查 `<html>` 標籤是否有 `dark` class。

#### 9.2 測試語言切換

在瀏覽器控制台執行：

```javascript
// 切換到英文
localStorage.setItem("tradingAgent_localSettings", JSON.stringify({ theme: "system", language: "en-US" }));
location.reload();
```

檢查頁面文字是否切換到英文。

---

## 功能說明

### 主題切換功能

-   **三種模式**：Light（淺色）、Dark（深色）、System（跟隨系統）
-   **自動儲存**：設定自動儲存到 localStorage
-   **即時生效**：切換主題時立即套用，無需重新整理
-   **系統跟隨**：System 模式會自動跟隨作業系統的深色模式設定

### 語言切換功能

-   **多語言支援**：預設支援繁體中文和英文
-   **自動儲存**：設定自動儲存到 localStorage
-   **即時生效**：切換語言時立即套用，無需重新整理
-   **與 vue-i18n 整合**：自動同步到 vue-i18n 的 locale

---

## 技術架構

### 依賴關係

```
useTheme
  ├── useLocalSettings (管理 localStorage)
  └── @vueuse/core (監聽系統主題偏好)

useLanguage
  ├── useLocalSettings (管理 localStorage)
  └── vue-i18n (國際化)

useLocalSettings
  └── localStorage (瀏覽器儲存)
```

### 資料流

```
使用者操作
  ↓
useLocalSettings.setTheme() / setLanguage()
  ↓
settings ref 更新
  ↓
watch 監聽變化
  ↓
自動儲存到 localStorage
  ↓
useTheme / useLanguage 監聽變化
  ↓
套用到 DOM / i18n
```

---

## 注意事項

> [!IMPORTANT]
>
> -   **localStorage Key**：預設使用 `tradingAgent_localSettings`，如需修改請在 `useLocalSettings.ts` 中更改 `STORAGE_KEY` 常數
> -   **Tailwind 深色模式**：必須使用 `darkMode: 'class'` 配置
> -   **vue-i18n 版本**：建議使用 v9.x 以上版本

> [!WARNING]
>
> -   **初始化順序**：必須在 `App.vue` 的 `onMounted` 中呼叫 `initTheme()` 和 `initLanguage()`
> -   **語言檔案**：確保 i18n 語言檔案已正確設定，否則語言切換會失效

> [!TIP]
>
> -   **擴展語言**：要新增其他語言，只需在 `ILocalSettings` 介面中加入新的語言代碼，並建立對應的語言檔案
> -   **自訂儲存 Key**：如果專案名稱不是 `tradingAgent`，建議修改 `STORAGE_KEY` 以避免與其他專案衝突

---

## 常見問題

### Q: 主題切換後沒有生效？

A: 檢查以下幾點：

1. Tailwind CSS 是否配置了 `darkMode: 'class'`
2. `initTheme()` 是否在 `App.vue` 的 `onMounted` 中呼叫
3. 瀏覽器控制台是否有錯誤訊息

### Q: 語言切換後沒有生效？

A: 檢查以下幾點：

1. vue-i18n 是否正確安裝和配置
2. 語言檔案是否存在
3. `initLanguage()` 是否在 `App.vue` 的 `onMounted` 中呼叫

### Q: 如何新增其他語言？

A:

1. 在 `ILocalSettings` 介面中加入新的語言代碼
2. 建立對應的語言檔案（如 `ja-JP.ts`）
3. 在 i18n 配置中註冊新語言
4. 在設定頁面的選項中加入新語言

---

## 相關文檔

-   [Tailwind CSS Dark Mode](https://tailwindcss.com/docs/dark-mode)
-   [Vue I18n 文檔](https://vue-i18n.intlify.dev/)
-   [VueUse useMediaQuery](https://vueuse.org/core/useMediaQuery/)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
