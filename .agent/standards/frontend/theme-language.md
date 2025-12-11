# 主題與語言切換使用規範

本文檔說明如何正確使用專案中的主題切換和語言切換功能。

---

## 概述

專案提供了兩個核心的使用者偏好設定功能：

-   **主題切換（useTheme）**：支援 Light、Dark、System 三種模式
-   **語言切換（useLanguage）**：支援多語言切換，與 vue-i18n 整合

這兩個功能都基於 `useLocalSettings` composable，設定會自動儲存到 localStorage。

---

## useLocalSettings（本地設定管理）

### 基本原則

> [!IMPORTANT]
>
> -   **單例模式**：`useLocalSettings` 使用單例模式，整個應用程式共享同一個 settings 實例
> -   **自動儲存**：任何設定變更都會自動儲存到 localStorage
> -   **響應式**：settings 是響應式的，變更會自動觸發相關的 watch

### 使用方式

#### 1. 匯入 Composable

```typescript
import { useLocalSettings } from "@/composables/useLocalSettings";

const { settings, setTheme, setLanguage, resetSettings } = useLocalSettings();
```

#### 2. 讀取設定

```typescript
// 讀取當前主題
console.log(settings.value.theme); // 'light' | 'dark' | 'system'

// 讀取當前語言
console.log(settings.value.language); // 'zh-TW' | 'en-US'
```

#### 3. 更新設定

```typescript
// 更新主題
setTheme("dark");

// 更新語言
setLanguage("en-US");

// 重置為預設值
resetSettings();
```

### 資料結構

```typescript
interface ILocalSettings {
    theme: "light" | "dark" | "system";
    language: "zh-TW" | "en-US";
}
```

### 預設值

```typescript
const DEFAULT_SETTINGS: ILocalSettings = {
    theme: "system",
    language: "zh-TW",
};
```

### localStorage Key

預設使用 `tradingAgent_localSettings` 作為 localStorage 的 key。

---

## useTheme（主題切換）

### 基本原則

> [!IMPORTANT]
>
> -   **三種模式**：Light（淺色）、Dark（深色）、System（跟隨系統）
> -   **即時生效**：切換主題時立即套用到 DOM，無需重新整理
> -   **系統跟隨**：System 模式會自動監聽作業系統的深色模式設定

### 使用方式

#### 1. 匯入 Composable

```typescript
import { useTheme } from "@/composables/useTheme";

const { isDark, userTheme, initTheme } = useTheme();
```

#### 2. 初始化主題

在 `App.vue` 的 `onMounted` 中呼叫：

```vue
<script setup lang="ts">
import { onMounted } from "vue";
import { useTheme } from "@/composables/useTheme";

const { initTheme } = useTheme();

onMounted(() => {
    initTheme();
});
</script>
```

#### 3. 讀取主題狀態

```typescript
// 判斷當前是否為深色模式
if (isDark.value) {
    console.log("目前是深色模式");
}

// 讀取使用者設定的主題（不是實際套用的主題）
console.log(userTheme.value); // 'light' | 'dark' | 'system'
```

#### 4. 切換主題

```vue
<script setup lang="ts">
import { useLocalSettings } from "@/composables/useLocalSettings";

const { setTheme } = useLocalSettings();

function switchToLight() {
    setTheme("light");
}

function switchToDark() {
    setTheme("dark");
}

function switchToSystem() {
    setTheme("system");
}
</script>
```

### 技術實作

#### 監聽系統主題

使用 `@vueuse/core` 的 `useMediaQuery` 監聽系統主題偏好：

```typescript
import { useMediaQuery } from "@vueuse/core";

const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
```

#### 計算實際主題

```typescript
const isDark = computed(() => {
    if (settings.value.theme === "dark") return true;
    if (settings.value.theme === "light") return false;
    return prefersDark.value; // system mode 跟隨系統設定
});
```

#### 套用主題到 DOM

```typescript
const applyTheme = (dark: boolean) => {
    const root = document.documentElement;
    if (dark) {
        root.classList.add("dark");
    } else {
        root.classList.remove("dark");
    }
};
```

### 最佳實踐

#### ✅ 正確範例

```vue
<script setup lang="ts">
import { useTheme } from "@/composables/useTheme";
import { useLocalSettings } from "@/composables/useLocalSettings";

const { isDark } = useTheme();
const { settings, setTheme } = useLocalSettings();

// 在 UI 中顯示當前主題
const themeLabel = computed(() => {
    switch (settings.value.theme) {
        case "light":
            return "淺色";
        case "dark":
            return "深色";
        case "system":
            return "系統預設";
    }
});

// 切換主題
function toggleTheme() {
    const themes: Array<ILocalSettings["theme"]> = ["light", "dark", "system"];
    const currentIndex = themes.indexOf(settings.value.theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
}
</script>

<template>
    <div>
        <p>當前主題：{{ themeLabel }}</p>
        <p>實際模式：{{ isDark ? "深色" : "淺色" }}</p>
        <button @click="toggleTheme">切換主題</button>
    </div>
</template>
```

#### ❌ 錯誤範例

```typescript
// ❌ 不要直接修改 settings.value.theme
settings.value.theme = "dark"; // 應該使用 setTheme('dark')

// ❌ 不要手動操作 DOM
document.documentElement.classList.add("dark"); // useTheme 會自動處理

// ❌ 不要在多個地方初始化
// 只應該在 App.vue 的 onMounted 中呼叫一次 initTheme()
```

### 常見場景

#### 主題選擇器

```vue
<template>
    <select v-model="localSettings.theme">
        <option value="light">淺色</option>
        <option value="dark">深色</option>
        <option value="system">系統預設</option>
    </select>
</template>

<script setup lang="ts">
import { useLocalSettings } from "@/composables/useLocalSettings";

const { settings: localSettings } = useLocalSettings();
</script>
```

#### 主題切換按鈕

```vue
<template>
    <button @click="toggleTheme" class="p-2 rounded">
        <i :class="isDark ? 'pi pi-moon' : 'pi pi-sun'"></i>
    </button>
</template>

<script setup lang="ts">
import { useTheme } from "@/composables/useTheme";
import { useLocalSettings } from "@/composables/useLocalSettings";

const { isDark } = useTheme();
const { settings, setTheme } = useLocalSettings();

function toggleTheme() {
    setTheme(isDark.value ? "light" : "dark");
}
</script>
```

#### 根據主題顯示不同內容

```vue
<template>
    <div>
        <img v-if="isDark" src="/logo-dark.png" alt="Logo" />
        <img v-else src="/logo-light.png" alt="Logo" />
    </div>
</template>

<script setup lang="ts">
import { useTheme } from "@/composables/useTheme";

const { isDark } = useTheme();
</script>
```

---

## useLanguage（語言切換）

### 基本原則

> [!IMPORTANT]
>
> -   **與 vue-i18n 整合**：自動同步語言設定到 vue-i18n
> -   **即時生效**：切換語言時立即套用，無需重新整理
> -   **自動儲存**：語言設定自動儲存到 localStorage

### 使用方式

#### 1. 匯入 Composable

```typescript
import { useLanguage } from "@/composables/useLanguage";

const { currentLanguage, changeLanguage, initLanguage } = useLanguage();
```

#### 2. 初始化語言

在 `App.vue` 的 `onMounted` 中呼叫：

```vue
<script setup lang="ts">
import { onMounted } from "vue";
import { useLanguage } from "@/composables/useLanguage";

const { initLanguage } = useLanguage();

onMounted(() => {
    initLanguage();
});
</script>
```

#### 3. 讀取當前語言

```typescript
// 讀取當前語言
console.log(currentLanguage()); // 'zh-TW' | 'en-US'
```

#### 4. 切換語言

```typescript
// 切換到英文
changeLanguage("en-US");

// 切換到繁體中文
changeLanguage("zh-TW");
```

### 技術實作

#### 監聽語言變化

```typescript
watch(
    () => settings.value.language,
    (newLanguage) => {
        i18n.locale.value = newLanguage;
    },
    { immediate: true }
);
```

### 最佳實踐

#### ✅ 正確範例

```vue
<script setup lang="ts">
import { useLanguage } from "@/composables/useLanguage";
import { useLocalSettings } from "@/composables/useLocalSettings";

const { changeLanguage } = useLanguage();
const { settings } = useLocalSettings();

// 在 UI 中顯示當前語言
const languageLabel = computed(() => {
    return settings.value.language === "zh-TW" ? "繁體中文" : "English";
});

// 切換語言
function switchLanguage(lang: "zh-TW" | "en-US") {
    changeLanguage(lang);
}
</script>

<template>
    <div>
        <p>當前語言：{{ languageLabel }}</p>
        <button @click="switchLanguage('zh-TW')">繁體中文</button>
        <button @click="switchLanguage('en-US')">English</button>
    </div>
</template>
```

#### ❌ 錯誤範例

```typescript
// ❌ 不要直接修改 i18n.locale
i18n.locale.value = "en-US"; // 應該使用 changeLanguage('en-US')

// ❌ 不要直接修改 settings.value.language
settings.value.language = "en-US"; // 應該使用 changeLanguage('en-US')

// ❌ 不要在多個地方初始化
// 只應該在 App.vue 的 onMounted 中呼叫一次 initLanguage()
```

### 常見場景

#### 語言選擇器

```vue
<template>
    <select v-model="localSettings.language" @change="handleLanguageChange">
        <option value="zh-TW">繁體中文</option>
        <option value="en-US">English</option>
    </select>
</template>

<script setup lang="ts">
import { useLocalSettings } from "@/composables/useLocalSettings";
import { useLanguage } from "@/composables/useLanguage";

const { settings: localSettings } = useLocalSettings();
const { changeLanguage } = useLanguage();

function handleLanguageChange() {
    changeLanguage(localSettings.value.language);
}
</script>
```

#### 語言切換按鈕

```vue
<template>
    <button @click="toggleLanguage">
        {{ currentLang === "zh-TW" ? "中" : "EN" }}
    </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useLocalSettings } from "@/composables/useLocalSettings";
import { useLanguage } from "@/composables/useLanguage";

const { settings } = useLocalSettings();
const { changeLanguage } = useLanguage();

const currentLang = computed(() => settings.value.language);

function toggleLanguage() {
    const newLang = currentLang.value === "zh-TW" ? "en-US" : "zh-TW";
    changeLanguage(newLang);
}
</script>
```

#### 監聽語言變化

```vue
<script setup lang="ts">
import { watch } from "vue";
import { useLocalSettings } from "@/composables/useLocalSettings";
import { useToast } from "@/composables/useToast";

const { settings } = useLocalSettings();
const toast = useToast();

watch(
    () => settings.value.language,
    (newLanguage) => {
        const langName = newLanguage === "zh-TW" ? "繁體中文" : "English";
        toast.success("語言已更新", `已切換至${langName}`);
    }
);
</script>
```

---

## 組合使用範例

### 完整的設定頁面

```vue
<template>
    <div class="p-4 max-w-2xl mx-auto">
        <h1 class="text-2xl font-bold mb-6">設定</h1>

        <!-- 主題設定 -->
        <div class="mb-6">
            <h2 class="text-lg font-semibold mb-3">主題模式</h2>
            <div class="space-y-2">
                <label v-for="theme in themeOptions" :key="theme.value" class="flex items-center">
                    <input type="radio" :value="theme.value" v-model="localSettings.theme" class="mr-2" />
                    <span>{{ theme.label }}</span>
                </label>
            </div>
            <p class="text-sm text-gray-500 mt-2">當前模式：{{ isDark ? "深色" : "淺色" }}</p>
        </div>

        <!-- 語言設定 -->
        <div class="mb-6">
            <h2 class="text-lg font-semibold mb-3">語言</h2>
            <select v-model="localSettings.language" class="border rounded px-3 py-2 w-full">
                <option value="zh-TW">繁體中文</option>
                <option value="en-US">English</option>
            </select>
        </div>

        <!-- 重置按鈕 -->
        <button @click="handleReset" class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600">重置為預設值</button>
    </div>
</template>

<script setup lang="ts">
import { watch } from "vue";
import { useTheme } from "@/composables/useTheme";
import { useLanguage } from "@/composables/useLanguage";
import { useLocalSettings } from "@/composables/useLocalSettings";
import { useToast } from "@/composables/useToast";
import { useConfirmDialog } from "@/composables/useConfirmDialog";

const { isDark } = useTheme();
const { changeLanguage } = useLanguage();
const { settings: localSettings, resetSettings } = useLocalSettings();
const toast = useToast();
const { confirm } = useConfirmDialog();

const themeOptions = [
    { label: "淺色", value: "light" },
    { label: "深色", value: "dark" },
    { label: "系統預設", value: "system" },
];

// 監聽主題變化
watch(
    () => localSettings.value.theme,
    (newTheme) => {
        const themeName = themeOptions.find((t) => t.value === newTheme)?.label;
        toast.success("主題已更新", `已切換至${themeName}模式`);
    }
);

// 監聽語言變化
watch(
    () => localSettings.value.language,
    (newLanguage) => {
        changeLanguage(newLanguage);
        const langName = newLanguage === "zh-TW" ? "繁體中文" : "English";
        toast.success("語言已更新", `已切換至${langName}`);
    }
);

// 重置設定
async function handleReset() {
    const result = await confirm({
        title: "重置確認",
        message: "確定要重置所有設定為預設值嗎？",
        severity: "warning",
    });

    if (result) {
        resetSettings();
        toast.success("重置成功", "所有設定已恢復為預設值");
    }
}
</script>
```

---

## 注意事項

> [!WARNING]
>
> -   **初始化順序**：必須在 `App.vue` 的 `onMounted` 中依序呼叫 `initTheme()` 和 `initLanguage()`
> -   **單例模式**：`useLocalSettings` 使用單例模式，不要嘗試建立多個實例
> -   **localStorage**：確保瀏覽器支援 localStorage，否則設定無法儲存

> [!TIP]
>
> -   **自動儲存**：所有設定變更都會自動儲存，不需要手動呼叫儲存函式
> -   **響應式**：settings 是響應式的，可以直接在 template 中使用
> -   **擴展性**：要新增其他語言，只需修改 `ILocalSettings` 介面和 i18n 配置

---

## 技術架構

### 依賴關係圖

```
useTheme
  ├── useLocalSettings
  │   └── localStorage
  └── @vueuse/core (useMediaQuery)

useLanguage
  ├── useLocalSettings
  │   └── localStorage
  └── vue-i18n

useLocalSettings
  └── localStorage
```

### 資料流

```
使用者操作（切換主題/語言）
  ↓
setTheme() / changeLanguage()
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

## 常見問題

### Q: 主題切換後重新整理頁面，主題沒有保留？

A: 檢查以下幾點：

1. 確認 `initTheme()` 在 `App.vue` 的 `onMounted` 中呼叫
2. 檢查瀏覽器控制台是否有 localStorage 相關錯誤
3. 確認瀏覽器沒有禁用 localStorage

### Q: System 模式沒有跟隨系統主題？

A: 檢查以下幾點：

1. 確認 `@vueuse/core` 已正確安裝
2. 檢查瀏覽器是否支援 `prefers-color-scheme` media query
3. 確認作業系統的深色模式設定是否正確

### Q: 語言切換後部分文字沒有變化？

A: 檢查以下幾點：

1. 確認該文字有使用 `$t()` 或 `t()` 進行翻譯
2. 檢查語言檔案中是否有對應的翻譯 key
3. 確認 vue-i18n 配置是否正確

### Q: 如何新增其他語言？

A:

1. 在 `ILocalSettings` 介面中加入新的語言代碼
2. 建立對應的語言檔案（如 `ja-JP.ts`）
3. 在 i18n 配置中註冊新語言
4. 在設定頁面的選項中加入新語言選項

### Q: 如何自訂 localStorage Key？

A: 在 `useLocalSettings.ts` 中修改 `STORAGE_KEY` 常數：

```typescript
const STORAGE_KEY = "yourApp_localSettings";
```

---

## 相關文檔

-   [安裝主題與語言切換 Workflow](../../workflows/add-theme-language.md)
-   [Tailwind CSS Dark Mode](https://tailwindcss.com/docs/dark-mode)
-   [Vue I18n 文檔](https://vue-i18n.intlify.dev/)
-   [VueUse useMediaQuery](https://vueuse.org/core/useMediaQuery/)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
