# Tailwind CSS v4 與樣式開發規範

本文件概述了專案中的樣式編碼標準，特別針對 **Tailwind CSS v4** 與 **Vue 3** 環境。

## 1. 核心原則：Utility-First (工具類優先)

**嚴禁**撰寫自定義 CSS。 **嚴禁**使用 `@apply`。
所有樣式都應該透過 Tailwind 工具類 (Utility Classes) 直接應用於 `<template>` 中的 HTML 元素上。

### ✅ 正確 (Correct)

```html
<div class="fixed z-50 flex items-center p-4 bg-white shadow-lg rounded-xl dark:bg-gray-800">
    <!-- 內容 -->
</div>
```

### ❌ 錯誤 (Incorrect)

```html
<template>
    <div class="card"></div>
</template>

<style scoped>
    .card {
        @apply fixed z-50 flex items-center p-4 bg-white shadow-lg rounded-xl; /* ❌ 避免使用 @apply */
    }
</style>
```

---

## 2. `@apply` 使用禁令

Tailwind CSS v4 (特別是在 Vite 環境下) 對於樣式隔離有更嚴格的限制。

-   **問題**: 在 `@apply` 中使用如 `dark:`、`hover:` 或 `sm:` 等變體 (variants)，經常會導致建置錯誤或無效，因為 CSS 上下文在此時可能無法正確存取主題配置。
-   **規則**: **完全避免使用 `@apply`。** 如果你發現自己需要使用它，通常代表你沒有有效地拆分組件。

---

## 3. 深色模式 (Dark Mode)

請直接在 template 中使用標準的 `dark:` 變體。

-   **不要**撰寫 CSS media queries 來處理深色模式。
-   **不要**在 `<style>` 區塊中使用 `.dark` 選擇器 (除非萬不得已)。

### ✅ 正確 (Correct)

```html
<p class="text-gray-900 dark:text-gray-100">支援深色模式的文字。</p>
```

---

## 4. 顏色使用規範 (Color Palette)

請使用 Tailwind CSS 預設的標準色票 (如 `gray`, `red`, `blue` 等)，除非已明確配置自定義擴充。

-   **問題**: 使用如 `surface-*` 等未定義的顏色名稱會導致樣式在深色模式下無效或回退到預設值。
-   **規則**: **優先使用 `gray-*` 系列作為中性色**。

### ✅ 正確 (Correct)

```html
<div class="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"></div>
```

### ❌ 錯誤 (Incorrect)

```html
<!-- ❌ 如果 'surface' 未在 tailwind 配置中定義，這些將不起作用 -->
<div class="bg-surface-50 dark:bg-surface-900"></div>
```

---

## 5. 第三方組件樣式 (PrimeVue)

當使用 PrimeVue 組件時，**嚴禁**使用 `:deep()` CSS 覆蓋。
請改用 **PassThrough (`pt`)** 屬性，將 Tailwind 類別直接注入到組件的內部元素中。

### ✅ 正確 (PassThrough)

```vue
<Dialog
    :pt="{
        root: { class: 'border border-gray-200 dark:border-gray-700' },
        header: { class: 'bg-gray-50 dark:bg-gray-800 p-4' },
        content: { class: 'p-4 dark:bg-gray-800' },
    }"
>
</Dialog>
```

### ❌ 錯誤 (CSS Overrides)

```css
/* ❌ 在 v4 中使用變體會導致建置錯誤，且難以維護 */
:deep(.p-dialog-header) {
    @apply dark:bg-gray-800;
}
```

---

## 6. CSS 使用例外：動畫 (Animations)

唯一可以使用 `<style>`區塊的情況是：

1.  Vue `<Transition>` 和 `<TransitionGroup>` 的進場/退場類別 (當 utility classes 如 `transition-all` 無法涵蓋複雜的階段時)。
2.  Tailwind utilities 無法表達的複雜自定義 keyframe 動畫 (極少見)。

即便如此，若是可能，仍應優先在 transition props 中使用 Tailwind utilities：

```html
<Transition
    enter-active-class="transition-opacity duration-300"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-300"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
>
    <div v-if="show">...</div>
</Transition>
```

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-09 | 初始版本 | -    |
