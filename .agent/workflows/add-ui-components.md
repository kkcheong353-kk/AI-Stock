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

從 `.agent/templates` 目錄複製以下檔案到目標專案：

#### UI 組件

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/components/ui"

# 複製組件檔案
Copy-Item ".agent/templates/components/ui/ConfirmationDialog.vue" "client/src/components/ui/"
Copy-Item ".agent/templates/components/ui/ToastNotification.vue" "client/src/components/ui/"
Copy-Item ".agent/templates/components/ui/LoadingIndicator.vue" "client/src/components/ui/"
Copy-Item ".agent/templates/components/ui/index.ts" "client/src/components/ui/"
```

#### Composables

```powershell
# 建立目錄（如果不存在）
New-Item -ItemType Directory -Force -Path "client/src/composables"

# 複製 composables
Copy-Item ".agent/templates/composables/useConfirmDialog.ts" "client/src/composables/"
Copy-Item ".agent/templates/composables/useToast.ts" "client/src/composables/"
```

> **注意**：這些檔案會從當前專案的 `.agent/templates` 目錄複製，確保你已經有這些模板檔案。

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

### 4. 確認 main.ts 配置

> [!NOTE] > **重要說明**：此模板組件使用自訂實作，**不依賴** PrimeVue 的 `ToastService` 和 `ConfirmationService`。
> 請**不要**註冊這些服務，也不要在 App.vue 中添加 `<Toast />` 或 `<ConfirmDialog />`。

確保 `client/src/main.ts` 已包含基本的 PrimeVue 配置：

```typescript
import { createApp } from "vue";
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura"; // 或其他主題
import Tooltip from "primevue/tooltip"; // 可選：如果需要使用 Tooltip 指令

import App from "./App.vue";

const app = createApp(App);

// 註冊 PrimeVue
app.use(PrimeVue, {
    theme: {
        preset: Aura, // 或你使用的主題
        options: {
            darkModeSelector: ".dark",
        },
    },
});

// 可選：註冊 Tooltip 指令（這個可以使用）
app.directive("tooltip", Tooltip);

app.mount("#app");
```

> [!NOTE]
>
> **可以使用的 PrimeVue 功能**：
>
> -   ✅ PrimeVue 主題配置
> -   ✅ PrimeVue 的其他 UI 組件（Button、Dialog、DataTable 等）
> -   ✅ PrimeVue 指令（如 `Tooltip`、`Ripple` 等）
>
> 這些不會與自訂的 `ConfirmationDialog` 和 `ToastNotification` 衝突。

> [!CAUTION]
>
> **不要註冊 PrimeVue 的 ToastService 和 ConfirmationService**
>
> 專案使用自訂的 composables，**不需要**以下程式碼：
>
> ```typescript
> // ❌ 不要這樣做！
> import ToastService from "primevue/toastservice";
> import ConfirmationService from "primevue/confirmationservice";
> import Toast from "primevue/toast";
> import ConfirmDialog from "primevue/confirmdialog";
>
> app.use(ToastService); // ❌ 不需要
> app.use(ConfirmationService); // ❌ 不需要
> app.component("Toast", Toast); // ❌ 不需要
> app.component("ConfirmDialog", ConfirmDialog); // ❌ 不需要
> ```
>
> 同樣地，在 `App.vue` 中也**不要**加入：
>
> ```vue
> <!-- ❌ 不要這樣做！ -->
> <template>
>     <div id="app">
>         <ConfirmDialog />
>         <!-- ❌ 不需要 -->
>         <Toast />
>         <!-- ❌ 不需要 -->
>     </div>
> </template>
> ```
>
> **原因**：專案使用自訂的 `ConfirmationDialog` 和 `ToastNotification` 組件，它們有自己的實作邏輯，不依賴 PrimeVue 的服務。

### 5. 確認 PrimeVue 依賴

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

### 6. 確認 Tailwind CSS 配置

確保 `tailwind.config.js` 包含深色模式配置：

```javascript
export default {
    darkMode: "class", // 或 'media'
    // ...其他配置
};
```

### 7. 驗證安裝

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

## 故障排除 (Troubleshooting)

### Error: No PrimeVue Toast provided!

如果你看到這個錯誤，表示你**錯誤地**匯入了 PrimeVue 的 `useToast`，而不是專案自訂的 composable。

**❌ 錯誤寫法：**

```typescript
import { useToast } from "primevue/usetoast"; // 錯誤！這是 PrimeVue 的
```

**✅ 正確寫法：**

```typescript
import { useToast } from "@/composables/useToast"; // 正確！這是專案自訂的
```

請檢查你的 import 路徑。
