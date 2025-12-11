---
description: 在新專案中安裝 UI 組件（ConfirmationDialog、ToastNotification、LoadingIndicator）
---

# 安裝 UI 組件 Workflow

此 workflow 用於在新的 Vue 3 專案中安裝常用的 UI 組件，包括確認對話框、通知訊息和載入指示器。

---

## 前置條件

確保專案已安裝以下依賴：

-   Vue 3
-   PrimeVue 4.4.1+
-   Tailwind CSS（已配置深色模式）
-   TypeScript

---

## 步驟

### 1. 確認專案結構

確保專案有以下目錄結構：

```
client/
├── src/
│   ├── components/
│   │   └── ui/
│   ├── composables/
│   └── App.vue
```

### 2. 複製組件檔案

從來源專案複製以下檔案到目標專案：

#### UI 組件

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/components/ui"

# 複製組件檔案
Copy-Item "SOURCE_PROJECT/client/src/components/ui/ConfirmationDialog.vue" "client/src/components/ui/"
Copy-Item "SOURCE_PROJECT/client/src/components/ui/ToastNotification.vue" "client/src/components/ui/"
Copy-Item "SOURCE_PROJECT/client/src/components/ui/LoadingIndicator.vue" "client/src/components/ui/"
Copy-Item "SOURCE_PROJECT/client/src/components/ui/index.ts" "client/src/components/ui/"
```

#### Composables

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/composables"

# 複製 composables
Copy-Item "SOURCE_PROJECT/client/src/composables/useConfirmDialog.ts" "client/src/composables/"
Copy-Item "SOURCE_PROJECT/client/src/composables/useToast.ts" "client/src/composables/"
```

> **注意**：請將 `SOURCE_PROJECT` 替換為來源專案的實際路徑。

### 3. 整合到 App.vue

修改 `client/src/App.vue`，加入以下內容：

#### 3.1 在 template 中加入組件

```vue
<template>
    <div id="app">
        <!-- 你的其他內容 -->
        <router-view />

        <!-- 加入以下兩行 -->
        <ConfirmationDialog ref="confirmDialogRef" />
        <ToastNotification ref="toastRef" position="top-right" />
    </div>
</template>
```

#### 3.2 在 script 中加入初始化邏輯

```vue
<script setup lang="ts">
import { ref, onMounted } from "vue";
// 匯入組件
import { ConfirmationDialog, ToastNotification } from "@/components/ui";
// 匯入 composables
import { useConfirmDialog } from "@/composables/useConfirmDialog";
import { useToast } from "@/composables/useToast";

// 建立 refs
const confirmDialogRef = ref();
const toastRef = ref();

// 取得 composables
const { setDialogRef } = useConfirmDialog();
const { setToastRef } = useToast();

// 初始化
onMounted(() => {
    setDialogRef(confirmDialogRef.value);
    setToastRef(toastRef.value);
});
</script>
```

### 4. 確認 PrimeVue 依賴

確保 `package.json` 包含以下依賴：

```json
{
    "dependencies": {
        "primevue": "^4.4.1",
        "@primevue/themes": "^4.4.1"
    }
}
```

如果缺少，執行：

```powershell
pnpm add primevue @primevue/themes
```

### 5. 確認 Tailwind CSS 配置

確保 `tailwind.config.js` 包含深色模式配置：

```javascript
export default {
    darkMode: "class", // 或 'media'
    // ...其他配置
};
```

### 6. 驗證安裝

在任何 Vue 組件中測試：

```vue
<script setup lang="ts">
import { useConfirmDialog } from "@/composables/useConfirmDialog";
import { useToast } from "@/composables/useToast";

const { confirm } = useConfirmDialog();
const toast = useToast();

async function testDialog() {
    const result = await confirm({
        title: "測試對話框",
        message: "這是一個測試訊息",
        severity: "info",
    });

    if (result) {
        toast.success("成功", "你點擊了確認");
    } else {
        toast.info("取消", "你點擊了取消");
    }
}
</script>

<template>
    <button @click="testDialog">測試 UI 組件</button>
</template>
```

---

## 使用範例

### ConfirmDialog

```typescript
import { useConfirmDialog } from "@/composables/useConfirmDialog";

const { confirm } = useConfirmDialog();

// 基本用法
await confirm({
    title: "刪除確認",
    message: "確定要刪除這個項目嗎？",
    severity: "danger",
    confirmLabel: "刪除",
    cancelLabel: "取消",
});

// 帶非同步操作
await confirm({
    title: "提交確認",
    message: "確定要提交嗎？",
    severity: "warning",
    onConfirm: async () => {
        await submitData();
    },
});
```

### Toast

```typescript
import { useToast } from "@/composables/useToast";

const toast = useToast();

// 成功訊息（3 秒後消失）
toast.success("操作成功", "資料已儲存");

// 錯誤訊息（5 秒後消失）
toast.error("操作失敗", "請稍後再試");

// 警告訊息（4 秒後消失）
toast.warning("注意", "此操作不可逆");

// 資訊訊息（3 秒後消失）
toast.info("提示", "這是一個提示訊息");

// 自訂顯示時間
toast.add({
    severity: "success",
    summary: "自訂訊息",
    detail: "這個訊息會顯示 10 秒",
    life: 10000,
});
```

### LoadingIndicator

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LoadingIndicator } from "@/components/ui";

const isLoading = ref(false);
const loadingProgress = ref(0);

async function loadData() {
    isLoading.value = true;
    loadingProgress.value = 0;

    // 模擬載入進度
    const interval = setInterval(() => {
        loadingProgress.value += 10;
        if (loadingProgress.value >= 100) {
            clearInterval(interval);
            isLoading.value = false;
        }
    }, 500);
}
</script>

<template>
    <div>
        <button @click="loadData">載入資料</button>

        <!-- 基本用法 -->
        <LoadingIndicator :visible="isLoading" />

        <!-- 帶進度條 -->
        <LoadingIndicator :visible="isLoading" title="載入中" message="請稍候..." :showProgress="true" :progress="loadingProgress" />
    </div>
</template>
```

---

## 組件特點

### ConfirmationDialog

-   ✅ 支援 4 種嚴重程度（info、warning、danger、success）
-   ✅ 自動圖示和顏色配置
-   ✅ 支援非同步確認操作（顯示 loading）
-   ✅ Promise-based API
-   ✅ 深色模式支援

### ToastNotification

-   ✅ 支援 4 種訊息類型（success、error、warning、info）
-   ✅ 美觀的漸層背景
-   ✅ 自動消失（可自訂時間）
-   ✅ 支援 6 種位置（top/bottom + left/center/right）
-   ✅ 進度條動畫
-   ✅ 滑入/滑出動畫
-   ✅ 深色模式支援

### LoadingIndicator

-   ✅ 雙層旋轉動畫
-   ✅ 支援進度百分比顯示
-   ✅ 淡入/淡出過渡效果
-   ✅ 固定在右下角
-   ✅ 深色模式支援

---

## 注意事項

1. **PrimeVue 版本**：確保使用 PrimeVue 4.4.1 或更高版本
2. **Tailwind CSS**：組件使用 Tailwind CSS 類別，確保已正確配置
3. **深色模式**：組件支援深色模式，需要在 Tailwind 配置中啟用 `darkMode: 'class'`
4. **TypeScript**：組件使用 TypeScript，確保專案支援 TS
5. **全域註冊**：組件必須在 `App.vue` 中全域註冊才能使用 composables

---

## 相關文檔

-   [PrimeVue Dialog](https://primevue.org/dialog/)
-   [PrimeVue Button](https://primevue.org/button/)
-   [Vue 3 Composition API](https://vuejs.org/guide/extras/composition-api-faq.html)
-   [Tailwind CSS Dark Mode](https://tailwindcss.com/docs/dark-mode)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
