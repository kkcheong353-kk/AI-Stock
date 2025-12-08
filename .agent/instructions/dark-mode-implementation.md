# 前端 Dark Mode 實作規範 (Tailwind CSS v4 + PrimeVue v4)

本規範說明如何在 Vue 3 專案中,正確整合 **Tailwind CSS v4** 與 **PrimeVue v4** 的深色模式 (Dark Mode),確保兩者使用統一的切換機制。

## 1. 核心機制

-   **統一 Selector**: 統一使用 `.dark` class 作為深色模式的觸發條件。
-   **作用對象**: 將 `.dark` class 套用在 `<html>` (document.documentElement) 根元素上。

## 2. Tailwind CSS v4 配置

Tailwind CSS v4 不再依賴 `tailwind.config.js` 來開啟 class 模式,而是直接在 CSS 檔案中定義。

### 步驟

1. **移除** `tailwind.config.js` (如果只為了開啟 dark mode,此檔案不再需要)。
2. 在全域 CSS 檔案 (例如 `src/assets/global.css`) 中,加入自定義 variant:

```css
@import "tailwindcss";

/* 定義 dark variant 使用 .dark class */
@custom-variant dark (&:where(.dark, .dark *));
```

這樣設定後,HTML 元素如有 `.dark` class,`dark:` 前綴的樣式就會生效。

## 3. PrimeVue v4 配置

PrimeVue (使用 Aura 等 Preset) 預設可能使用 `@media` 查詢或不同的 selector,必須強制它跟隨 `.dark` class。

### `src/main.ts` 設定

```typescript
app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            prefix: "p",
            // 重要: 將選擇器設為 .dark 以配合 Tailwind
            darkModeSelector: ".dark",
            cssLayer: false,
        },
    },
});
```

## 4. 主題切換邏輯 (Composable)

實作 `useTheme` 時,只需控制 `<html>` 標籤上的 `dark` class。

```typescript
// src/composables/useTheme.ts

const applyTheme = (dark: boolean) => {
    const root = document.documentElement;
    if (dark) {
        root.classList.add("dark");
    } else {
        root.classList.remove("dark");
    }
};
```

## 5. 常見問題與除錯

1. **樣式優先級 (CSS Specificity)**:
   如果您發現 `dark:` 樣式沒有生效,檢查 `main.ts` 中的 import 順序。建議將包含 Tailwind 的 CSS 放在最後引入,或確保其優先級正確。

2. **開發伺服器緩存**:
   修改完 Tailwind v4 的 CSS 設定 (`@custom-variant`) 後,通常需要重啟 Vite 開發伺服器 (`npm run dev`) 才會生效。

3. **DevTools 檢查**:
   使用瀏覽器 DevTools 檢查 `<html>` 標籤:

    - 深色模式:`<html class="dark">`
    - 淺色模式:`<html>` (無 dark class)

4. **⚠️ 避免使用 @vueuse/core 的 useDark**:

    **問題**: `@vueuse/core` 的 `useDark()` 會自動管理 `<html>` 的 `dark` class,與我們的 `useTheme` 衝突!

    **錯誤示例**:

    ```typescript
    // ❌ 不要這樣做!
    import { useDark } from "@vueuse/core";
    const isDark = useDark();
    ```

    **正確做法**:

    ```typescript
    // ✅ 使用我們自己的 useTheme
    import { useTheme } from "@/composables/useTheme";
    const { isDark } = useTheme();
    ```

    **原因**:

    - `useDark()` 會建立自己的 watch 來管理 DOM class
    - 這會與 `useTheme` 的邏輯衝突
    - 導致主題設定被意外覆蓋

    **已知案例**: `useChart.ts` 曾經使用 `useDark()` 導致在分析詳情頁自動切換到深色模式

## 6. 最佳實踐

1. **統一使用 useTheme**: 所有需要判斷深色模式的地方,都應該使用 `useTheme` composable
2. **避免直接操作 DOM**: 不要在其他地方直接添加/移除 `dark` class
3. **主題設定儲存**: 使用 `useLocalSettings` 管理主題設定,儲存在 localStorage
4. **響應式更新**: 依賴 `useTheme` 的 `isDark` computed 來響應主題變化

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
