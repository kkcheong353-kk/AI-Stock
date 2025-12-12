# UI 組件使用規範

本文檔說明如何正確使用專案中的三個核心 UI 組件：ConfirmationDialog、ToastNotification 和 LoadingIndicator。

---

## 概述

這三個組件提供了統一的使用者互動體驗：

-   **ConfirmationDialog**：用於需要使用者確認的操作
-   **ToastNotification**：用於顯示操作結果或系統訊息
-   **LoadingIndicator**：用於顯示載入狀態

所有組件都支援深色模式，並使用 Tailwind CSS 和 PrimeVue。

> [!CAUTION]
>
> **不要使用 PrimeVue 的 ToastService 和 ConfirmationService**
>
> 本專案使用**自訂的** `ConfirmationDialog` 和 `ToastNotification` 組件，**不依賴** PrimeVue 的服務。
>
> **錯誤做法（不要這樣做）**：
>
> ```typescript
> // ❌ main.ts - 不要註冊這些服務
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
> ```vue
> <!-- ❌ App.vue - 不要加入這些組件 -->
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
> ```typescript
> // ❌ 組件中 - 不要匯入 PrimeVue 的 composables
> import { useToast } from "primevue/usetoast"; // ❌ 錯誤！
> ```
>
> **正確做法**：
>
> ```typescript
> // ✅ 組件中 - 使用專案自訂的 composables
> import { useToast } from "@/composables/useToast";
> import { useConfirmDialog } from "@/composables/useConfirmDialog";
> ```
>
> 詳細安裝步驟請參考：[安裝 UI 組件 Workflow](../../workflows/add-ui-components.md)

> [!NOTE]
>
> **可以使用的 PrimeVue 功能**：
>
> -   ✅ PrimeVue 主題配置
> -   ✅ PrimeVue 的其他 UI 組件（Button、Dialog、DataTable、Select 等）
> -   ✅ PrimeVue 指令（如 `Tooltip`、`Ripple` 等）
>
> 這些不會與自訂的 `ConfirmationDialog` 和 `ToastNotification` 衝突。

---

## ConfirmationDialog（確認對話框）

### 基本原則

> [!IMPORTANT]
>
> -   **必須使用**：所有破壞性操作（刪除、清空、重置等）
> -   **建議使用**：重要的提交操作（發布、支付、匯出等）
> -   **避免濫用**：不要在每個操作都使用，會降低使用者體驗

### 使用方式

#### 1. 匯入 Composable

```typescript
import { useConfirmDialog } from "@/composables/useConfirmDialog";

const { confirm } = useConfirmDialog();
```

#### 2. 基本用法

```typescript
// 簡單確認
const result = await confirm({
    title: "確認操作",
    message: "確定要執行此操作嗎？",
    severity: "info",
});

if (result) {
    // 使用者點擊確認
    console.log("已確認");
} else {
    // 使用者點擊取消
    console.log("已取消");
}
```

#### 3. 帶非同步操作

```typescript
await confirm({
    title: "刪除確認",
    message: "確定要刪除這個項目嗎？",
    severity: "danger",
    confirmLabel: "刪除",
    cancelLabel: "取消",
    onConfirm: async () => {
        // 這裡的操作會自動顯示 loading 狀態
        await deleteItem(itemId);
    },
});
```

#### 4. 帶詳細資訊

```typescript
await confirm({
    title: "清空資料",
    message: "確定要清空所有資料嗎？",
    details: "此操作將刪除所有歷史記錄，且無法復原。",
    severity: "danger",
    confirmLabel: "確定清空",
    cancelLabel: "取消",
});
```

### Severity 使用指南

| Severity  | 使用場景               | 圖示顏色 | 範例               |
| --------- | ---------------------- | -------- | ------------------ |
| `info`    | 一般資訊確認           | 藍色     | 確認提交、確認儲存 |
| `warning` | 需要注意的操作         | 橙色     | 覆蓋檔案、變更設定 |
| `danger`  | 破壞性操作、不可逆操作 | 紅色     | 刪除、清空、重置   |
| `success` | 正面的確認（較少使用） | 綠色     | 確認發布、確認完成 |

### 最佳實踐

#### ✅ 正確範例

```typescript
// 1. 刪除操作 - 使用 danger
await confirm({
    title: "刪除確認",
    message: `確定要刪除「${itemName}」嗎？`,
    details: "刪除後無法復原。",
    severity: "danger",
    confirmLabel: "刪除",
    cancelLabel: "取消",
});

// 2. 提交操作 - 使用 warning
await confirm({
    title: "提交確認",
    message: "確定要提交這筆訂單嗎？",
    details: "提交後將無法修改訂單內容。",
    severity: "warning",
    confirmLabel: "提交",
    cancelLabel: "再檢查一次",
});

// 3. 一般確認 - 使用 info
await confirm({
    title: "儲存確認",
    message: "確定要儲存變更嗎？",
    severity: "info",
});
```

#### ❌ 錯誤範例

```typescript
// ❌ 不要在簡單操作使用確認對話框
await confirm({
    title: "確認",
    message: "確定要開啟這個頁面嗎？", // 太簡單的操作
});

// ❌ 不要使用模糊的訊息
await confirm({
    title: "確認",
    message: "確定嗎？", // 訊息不清楚
});

// ❌ 不要在刪除操作使用 info
await confirm({
    title: "刪除",
    message: "確定要刪除嗎？",
    severity: "info", // 應該使用 danger
});
```

### 常見場景

#### 刪除單一項目

```typescript
async function handleDelete(item: Item) {
    const result = await confirm({
        title: "刪除確認",
        message: `確定要刪除「${item.name}」嗎？`,
        details: "刪除後無法復原。",
        severity: "danger",
        confirmLabel: "刪除",
        cancelLabel: "取消",
    });

    if (result) {
        await deleteItem(item.id);
        toast.success("刪除成功", `已刪除「${item.name}」`);
    }
}
```

#### 批次刪除

```typescript
async function handleBatchDelete(items: Item[]) {
    const result = await confirm({
        title: "批次刪除",
        message: `確定要刪除 ${items.length} 個項目嗎？`,
        details: "此操作將刪除所有選中的項目，且無法復原。",
        severity: "danger",
        confirmLabel: `刪除 ${items.length} 個項目`,
        cancelLabel: "取消",
    });

    if (result) {
        await batchDeleteItems(items.map((i) => i.id));
        toast.success("刪除成功", `已刪除 ${items.length} 個項目`);
    }
}
```

#### 表單提交前確認

```typescript
async function handleSubmit() {
    const result = await confirm({
        title: "提交確認",
        message: "確定要提交這份表單嗎？",
        details: "提交後將無法修改，請確認所有資料正確。",
        severity: "warning",
        confirmLabel: "確定提交",
        cancelLabel: "再檢查一次",
    });

    if (result) {
        await submitForm();
        toast.success("提交成功", "表單已成功提交");
    }
}
```

---

## ToastNotification（通知訊息）

### 基本原則

> [!IMPORTANT]
>
> -   **必須使用**：所有操作結果（成功、失敗）
> -   **建議使用**：重要的系統訊息、提示資訊
> -   **避免濫用**：不要在每個小動作都顯示通知

### 使用方式

#### 1. 匯入 Composable

```typescript
import { useToast } from "@/composables/useToast";

const toast = useToast();
```

#### 2. 基本用法

```typescript
// 成功訊息（3 秒後消失）
toast.success("操作成功", "資料已成功儲存");

// 錯誤訊息（5 秒後消失）
toast.error("操作失敗", "無法連接到伺服器，請稍後再試");

// 警告訊息（4 秒後消失）
toast.warning("注意", "此操作可能需要較長時間");

// 資訊訊息（3 秒後消失）
toast.info("提示", "系統將在 5 分鐘後進行維護");
```

#### 3. 自訂顯示時間

```typescript
// 顯示 10 秒
toast.add({
    severity: "error",
    summary: "嚴重錯誤",
    detail: "系統發生錯誤，請聯繫管理員",
    life: 10000,
});

// 不自動消失（設為 0 或不設定 life）
toast.add({
    severity: "warning",
    summary: "重要通知",
    detail: "請手動關閉此訊息",
});
```

### Severity 使用指南

| Severity  | 使用場景                 | 顏色 | 預設時間 | 範例                   |
| --------- | ------------------------ | ---- | -------- | ---------------------- |
| `success` | 操作成功                 | 綠色 | 3 秒     | 儲存成功、刪除成功     |
| `error`   | 操作失敗、系統錯誤       | 紅色 | 5 秒     | 網路錯誤、驗證失敗     |
| `warning` | 警告訊息、需要注意的情況 | 橙色 | 4 秒     | 資料即將過期、權限不足 |
| `info`    | 一般資訊、提示           | 藍色 | 3 秒     | 系統維護通知、功能提示 |

### 最佳實踐

#### ✅ 正確範例

```typescript
// 1. 成功操作 - 簡潔明確
toast.success("儲存成功", "資料已成功儲存");

// 2. 錯誤處理 - 提供解決方案
toast.error("儲存失敗", "網路連線異常，請檢查網路後重試");

// 3. 警告訊息 - 說明原因
toast.warning("權限不足", "你沒有權限執行此操作，請聯繫管理員");

// 4. 資訊提示 - 提供有用資訊
toast.info("自動儲存", "草稿已自動儲存於 2 分鐘前");
```

#### ❌ 錯誤範例

```typescript
// ❌ 訊息太模糊
toast.success("成功"); // 什麼成功？

// ❌ 訊息太長
toast.error("錯誤", "發生了一個非常嚴重的錯誤，系統無法處理你的請求，可能是因為網路連線問題，或者是伺服器正在維護，請稍後再試，如果問題持續發生，請聯繫技術支援團隊..."); // 太長了

// ❌ 使用錯誤的 severity
toast.success("刪除失敗"); // 失敗應該用 error

// ❌ 濫用通知
toast.info("點擊了按鈕"); // 不需要通知
```

### 常見場景

#### CRUD 操作

```typescript
// 新增
async function handleCreate(data: FormData) {
    try {
        await createItem(data);
        toast.success("新增成功", `已新增「${data.name}」`);
    } catch (error) {
        toast.error("新增失敗", "請稍後再試");
    }
}

// 更新
async function handleUpdate(id: string, data: FormData) {
    try {
        await updateItem(id, data);
        toast.success("更新成功", "資料已成功更新");
    } catch (error) {
        toast.error("更新失敗", "請稍後再試");
    }
}

// 刪除
async function handleDelete(id: string, name: string) {
    try {
        await deleteItem(id);
        toast.success("刪除成功", `已刪除「${name}」`);
    } catch (error) {
        toast.error("刪除失敗", "請稍後再試");
    }
}
```

#### 表單驗證

```typescript
function validateForm(data: FormData) {
    if (!data.email) {
        toast.warning("驗證失敗", "請輸入電子郵件");
        return false;
    }

    if (!isValidEmail(data.email)) {
        toast.warning("驗證失敗", "電子郵件格式不正確");
        return false;
    }

    return true;
}
```

#### 檔案上傳

```typescript
async function handleFileUpload(file: File) {
    // 檢查檔案大小
    if (file.size > 10 * 1024 * 1024) {
        toast.warning("檔案太大", "檔案大小不能超過 10MB");
        return;
    }

    // 檢查檔案類型
    if (!["image/jpeg", "image/png"].includes(file.type)) {
        toast.warning("檔案格式錯誤", "只支援 JPG 和 PNG 格式");
        return;
    }

    try {
        await uploadFile(file);
        toast.success("上傳成功", `已上傳「${file.name}」`);
    } catch (error) {
        toast.error("上傳失敗", "請稍後再試");
    }
}
```

#### 網路錯誤處理

```typescript
// 在 axios 攔截器中使用
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            toast.warning("登入逾時", "請重新登入");
        } else if (error.response?.status === 403) {
            toast.warning("權限不足", "你沒有權限執行此操作");
        } else if (error.response?.status === 404) {
            toast.error("找不到資源", "請求的資源不存在");
        } else if (error.response?.status >= 500) {
            toast.error("伺服器錯誤", "伺服器發生錯誤，請稍後再試");
        } else {
            toast.error("操作失敗", "請稍後再試");
        }
        return Promise.reject(error);
    }
);
```

---

## LoadingIndicator（載入指示器）

### 基本原則

> [!IMPORTANT]
>
> -   **必須使用**：耗時操作（超過 1 秒）
> -   **建議使用**：資料載入、檔案處理
> -   **避免濫用**：不要在快速操作使用

### 使用方式

#### 1. 匯入組件

```vue
<script setup lang="ts">
import { LoadingIndicator } from "@/components/ui";
import { ref } from "vue";

const isLoading = ref(false);
</script>

<template>
    <LoadingIndicator :visible="isLoading" />
</template>
```

#### 2. 基本用法

```vue
<script setup lang="ts">
import { ref } from "vue";

const isLoading = ref(false);

async function loadData() {
    isLoading.value = true;
    try {
        await fetchData();
    } finally {
        isLoading.value = false;
    }
}
</script>

<template>
    <div>
        <button @click="loadData">載入資料</button>
        <LoadingIndicator :visible="isLoading" title="載入中" />
    </div>
</template>
```

#### 3. 帶進度條

```vue
<script setup lang="ts">
import { ref } from "vue";

const isLoading = ref(false);
const loadingProgress = ref(0);

async function uploadFile(file: File) {
    isLoading.value = true;
    loadingProgress.value = 0;

    try {
        await uploadWithProgress(file, (progress) => {
            loadingProgress.value = progress;
        });
    } finally {
        isLoading.value = false;
    }
}
</script>

<template>
    <LoadingIndicator :visible="isLoading" title="上傳中" message="請稍候..." :showProgress="true" :progress="loadingProgress" />
</template>
```

#### 4. 自訂訊息

```vue
<template>
    <LoadingIndicator :visible="isLoading" title="處理中" message="正在分析資料，這可能需要幾分鐘..." />
</template>
```

### Props 說明

| Prop           | 類型      | 預設值     | 說明                |
| -------------- | --------- | ---------- | ------------------- |
| `visible`      | `boolean` | `false`    | 是否顯示載入指示器  |
| `title`        | `string`  | `'載入中'` | 標題文字            |
| `message`      | `string`  | `''`       | 詳細訊息            |
| `showProgress` | `boolean` | `false`    | 是否顯示進度條      |
| `progress`     | `number`  | `0`        | 進度百分比（0-100） |

### 最佳實踐

#### ✅ 正確範例

```typescript
// 1. 資料載入
async function loadData() {
    isLoading.value = true;
    try {
        const data = await fetchData();
        // 處理資料
    } catch (error) {
        toast.error("載入失敗", "請稍後再試");
    } finally {
        isLoading.value = false; // 確保一定會關閉
    }
}

// 2. 檔案上傳（帶進度）
async function uploadFile(file: File) {
    isLoading.value = true;
    loadingProgress.value = 0;

    try {
        await uploadWithProgress(file, (progress) => {
            loadingProgress.value = Math.round(progress * 100);
        });
        toast.success("上傳成功");
    } catch (error) {
        toast.error("上傳失敗");
    } finally {
        isLoading.value = false;
    }
}

// 3. 批次處理
async function processBatch(items: Item[]) {
    isLoading.value = true;
    loadingProgress.value = 0;

    try {
        for (let i = 0; i < items.length; i++) {
            await processItem(items[i]);
            loadingProgress.value = Math.round(((i + 1) / items.length) * 100);
        }
        toast.success("處理完成", `已處理 ${items.length} 個項目`);
    } catch (error) {
        toast.error("處理失敗");
    } finally {
        isLoading.value = false;
    }
}
```

#### ❌ 錯誤範例

```typescript
// ❌ 忘記關閉 loading
async function loadData() {
    isLoading.value = true;
    await fetchData();
    // 忘記設定 isLoading.value = false
}

// ❌ 沒有使用 try-finally
async function loadData() {
    isLoading.value = true;
    try {
        await fetchData();
        isLoading.value = false; // 如果出錯，這行不會執行
    } catch (error) {
        // loading 永遠不會關閉
    }
}

// ❌ 在快速操作使用
function quickOperation() {
    isLoading.value = true;
    doSomethingQuick(); // 只需要 0.1 秒
    isLoading.value = false;
}
```

### 常見場景

#### 頁面初始載入

```vue
<script setup lang="ts">
import { ref, onMounted } from "vue";

const isLoading = ref(false);
const data = ref([]);

onMounted(async () => {
    isLoading.value = true;
    try {
        data.value = await fetchData();
    } catch (error) {
        toast.error("載入失敗", "請重新整理頁面");
    } finally {
        isLoading.value = false;
    }
});
</script>

<template>
    <div>
        <LoadingIndicator :visible="isLoading" title="載入資料中" />
        <div v-if="!isLoading">
            <!-- 顯示資料 -->
        </div>
    </div>
</template>
```

#### 表單提交

```vue
<script setup lang="ts">
const isSubmitting = ref(false);

async function handleSubmit() {
    isSubmitting.value = true;
    try {
        await submitForm(formData.value);
        toast.success("提交成功");
        router.push("/success");
    } catch (error) {
        toast.error("提交失敗", "請稍後再試");
    } finally {
        isSubmitting.value = false;
    }
}
</script>

<template>
    <form @submit.prevent="handleSubmit">
        <!-- 表單欄位 -->
        <button type="submit" :disabled="isSubmitting">提交</button>
        <LoadingIndicator :visible="isSubmitting" title="提交中" />
    </form>
</template>
```

#### 大量資料匯出

```vue
<script setup lang="ts">
const isExporting = ref(false);
const exportProgress = ref(0);

async function handleExport() {
    isExporting.value = true;
    exportProgress.value = 0;

    try {
        await exportData((progress) => {
            exportProgress.value = Math.round(progress * 100);
        });
        toast.success("匯出成功");
    } catch (error) {
        toast.error("匯出失敗");
    } finally {
        isExporting.value = false;
    }
}
</script>

<template>
    <button @click="handleExport">匯出資料</button>
    <LoadingIndicator :visible="isExporting" title="匯出中" message="正在處理資料，請稍候..." :showProgress="true" :progress="exportProgress" />
</template>
```

---

## 組合使用範例

### 完整的 CRUD 操作

```vue
<script setup lang="ts">
import { ref } from "vue";
import { useConfirmDialog } from "@/composables/useConfirmDialog";
import { useToast } from "@/composables/useToast";
import { LoadingIndicator } from "@/components/ui";

const { confirm } = useConfirmDialog();
const toast = useToast();
const isLoading = ref(false);

// 新增
async function handleCreate(data: FormData) {
    isLoading.value = true;
    try {
        await createItem(data);
        toast.success("新增成功", `已新增「${data.name}」`);
    } catch (error) {
        toast.error("新增失敗", "請稍後再試");
    } finally {
        isLoading.value = false;
    }
}

// 刪除
async function handleDelete(item: Item) {
    const result = await confirm({
        title: "刪除確認",
        message: `確定要刪除「${item.name}」嗎？`,
        details: "刪除後無法復原。",
        severity: "danger",
        confirmLabel: "刪除",
        cancelLabel: "取消",
    });

    if (!result) return;

    isLoading.value = true;
    try {
        await deleteItem(item.id);
        toast.success("刪除成功", `已刪除「${item.name}」`);
    } catch (error) {
        toast.error("刪除失敗", "請稍後再試");
    } finally {
        isLoading.value = false;
    }
}
</script>

<template>
    <div>
        <!-- 你的 UI -->
        <LoadingIndicator :visible="isLoading" />
    </div>
</template>
```

---

## 與 i18n 整合

如果你的專案有安裝 `vue-i18n`，可以將這些 UI 組件與 i18n 整合，實現多語言支援。

### 前置條件

確保專案已安裝並配置 `vue-i18n`：

```bash
pnpm add vue-i18n
```

### 設定翻譯檔案

在 i18n 翻譯檔案中加入 UI 組件相關的翻譯：

#### `src/i18n/locales/zh-TW.ts`

```typescript
export default {
    ui: {
        confirm: {
            title: "確認",
            confirmButton: "確認",
            cancelButton: "取消",
            delete: {
                title: "刪除確認",
                message: "確定要刪除「{name}」嗎？",
                details: "刪除後無法復原。",
                confirmButton: "刪除",
            },
            submit: {
                title: "提交確認",
                message: "確定要提交嗎？",
                details: "提交後將無法修改。",
                confirmButton: "提交",
                cancelButton: "再檢查一次",
            },
        },
        toast: {
            success: {
                created: "新增成功",
                updated: "更新成功",
                deleted: "刪除成功",
                saved: "儲存成功",
            },
            error: {
                createFailed: "新增失敗",
                updateFailed: "更新失敗",
                deleteFailed: "刪除失敗",
                networkError: "網路連線異常，請檢查網路後重試",
                serverError: "伺服器發生錯誤，請稍後再試",
                tryAgain: "請稍後再試",
            },
            warning: {
                permissionDenied: "權限不足",
                permissionDeniedDetail: "你沒有權限執行此操作，請聯繫管理員",
            },
        },
        loading: {
            loading: "載入中",
            processing: "處理中",
            uploading: "上傳中",
            exporting: "匯出中",
            pleaseWait: "請稍候...",
        },
    },
};
```

#### `src/i18n/locales/en.ts`

```typescript
export default {
    ui: {
        confirm: {
            title: "Confirm",
            confirmButton: "Confirm",
            cancelButton: "Cancel",
            delete: {
                title: "Delete Confirmation",
                message: 'Are you sure you want to delete "{name}"?',
                details: "This action cannot be undone.",
                confirmButton: "Delete",
            },
            submit: {
                title: "Submit Confirmation",
                message: "Are you sure you want to submit?",
                details: "You cannot modify after submission.",
                confirmButton: "Submit",
                cancelButton: "Review Again",
            },
        },
        toast: {
            success: {
                created: "Created Successfully",
                updated: "Updated Successfully",
                deleted: "Deleted Successfully",
                saved: "Saved Successfully",
            },
            error: {
                createFailed: "Create Failed",
                updateFailed: "Update Failed",
                deleteFailed: "Delete Failed",
                networkError: "Network error, please check your connection and try again",
                serverError: "Server error, please try again later",
                tryAgain: "Please try again later",
            },
            warning: {
                permissionDenied: "Permission Denied",
                permissionDeniedDetail: "You do not have permission to perform this action",
            },
        },
        loading: {
            loading: "Loading",
            processing: "Processing",
            uploading: "Uploading",
            exporting: "Exporting",
            pleaseWait: "Please wait...",
        },
    },
};
```

### 使用範例

#### ConfirmDialog 與 i18n

```vue
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useConfirmDialog } from "@/composables/useConfirmDialog";

const { t } = useI18n();
const { confirm } = useConfirmDialog();

async function handleDelete(item: Item) {
    const result = await confirm({
        title: t("ui.confirm.delete.title"),
        message: t("ui.confirm.delete.message", { name: item.name }),
        details: t("ui.confirm.delete.details"),
        severity: "danger",
        confirmLabel: t("ui.confirm.delete.confirmButton"),
        cancelLabel: t("ui.confirm.cancelButton"),
    });

    if (result) {
        await deleteItem(item.id);
        toast.success(t("ui.toast.success.deleted"), t("ui.confirm.delete.message", { name: item.name }));
    }
}
</script>
```

#### Toast 與 i18n

```vue
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useToast } from "@/composables/useToast";

const { t } = useI18n();
const toast = useToast();

async function handleCreate(data: FormData) {
    try {
        await createItem(data);
        toast.success(t("ui.toast.success.created"), t("ui.confirm.delete.message", { name: data.name }));
    } catch (error) {
        toast.error(t("ui.toast.error.createFailed"), t("ui.toast.error.tryAgain"));
    }
}

// 網路錯誤處理
function handleNetworkError() {
    toast.error(t("ui.toast.error.networkError"), t("ui.toast.error.tryAgain"));
}
</script>
```

#### LoadingIndicator 與 i18n

```vue
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { ref } from "vue";
import { LoadingIndicator } from "@/components/ui";

const { t } = useI18n();
const isLoading = ref(false);

async function loadData() {
    isLoading.value = true;
    try {
        await fetchData();
    } finally {
        isLoading.value = false;
    }
}
</script>

<template>
    <LoadingIndicator :visible="isLoading" :title="t('ui.loading.loading')" :message="t('ui.loading.pleaseWait')" />
</template>
```

### 建立可重用的 i18n Helper

為了簡化使用，可以建立一個 helper composable：

#### `src/composables/useUIMessages.ts`

```typescript
import { useI18n } from "vue-i18n";

export function useUIMessages() {
    const { t } = useI18n();

    return {
        // Confirm Dialog 訊息
        confirm: {
            delete: (name: string) => ({
                title: t("ui.confirm.delete.title"),
                message: t("ui.confirm.delete.message", { name }),
                details: t("ui.confirm.delete.details"),
                confirmLabel: t("ui.confirm.delete.confirmButton"),
                cancelLabel: t("ui.confirm.cancelButton"),
                severity: "danger" as const,
            }),
            submit: () => ({
                title: t("ui.confirm.submit.title"),
                message: t("ui.confirm.submit.message"),
                details: t("ui.confirm.submit.details"),
                confirmLabel: t("ui.confirm.submit.confirmButton"),
                cancelLabel: t("ui.confirm.submit.cancelButton"),
                severity: "warning" as const,
            }),
        },

        // Toast 訊息
        toast: {
            success: {
                created: (name?: string) => ({
                    summary: t("ui.toast.success.created"),
                    detail: name ? t("ui.confirm.delete.message", { name }) : undefined,
                }),
                updated: () => ({
                    summary: t("ui.toast.success.updated"),
                    detail: undefined,
                }),
                deleted: (name: string) => ({
                    summary: t("ui.toast.success.deleted"),
                    detail: t("ui.confirm.delete.message", { name }),
                }),
            },
            error: {
                createFailed: () => ({
                    summary: t("ui.toast.error.createFailed"),
                    detail: t("ui.toast.error.tryAgain"),
                }),
                networkError: () => ({
                    summary: t("ui.toast.error.networkError"),
                    detail: t("ui.toast.error.tryAgain"),
                }),
            },
        },

        // Loading 訊息
        loading: {
            default: () => t("ui.loading.loading"),
            processing: () => t("ui.loading.processing"),
            uploading: () => t("ui.loading.uploading"),
            exporting: () => t("ui.loading.exporting"),
        },
    };
}
```

#### 使用 Helper

```vue
<script setup lang="ts">
import { useConfirmDialog } from "@/composables/useConfirmDialog";
import { useToast } from "@/composables/useToast";
import { useUIMessages } from "@/composables/useUIMessages";

const { confirm } = useConfirmDialog();
const toast = useToast();
const uiMsg = useUIMessages();

async function handleDelete(item: Item) {
    const result = await confirm(uiMsg.confirm.delete(item.name));

    if (result) {
        try {
            await deleteItem(item.id);
            const msg = uiMsg.toast.success.deleted(item.name);
            toast.success(msg.summary, msg.detail);
        } catch (error) {
            const msg = uiMsg.toast.error.networkError();
            toast.error(msg.summary, msg.detail);
        }
    }
}
</script>
```

### 最佳實踐

> [!TIP]
>
> -   **統一管理翻譯**：將所有 UI 組件相關的翻譯集中在 `ui` 命名空間下
> -   **使用 Helper**：建立 `useUIMessages` 來簡化常用訊息的使用
> -   **參數化訊息**：使用 i18n 的插值功能（如 `{name}`）來動態插入內容
> -   **保持一致性**：確保所有語言的翻譯結構一致

> [!NOTE]
> 即使專案沒有安裝 i18n，這些組件仍然可以正常使用，只需直接傳入文字即可。i18n 整合是可選的。

---

## 注意事項

> [!WARNING]
>
> -   **ConfirmDialog**：不要在每個操作都使用，只用於重要操作
> -   **Toast**：訊息要簡潔明確，避免太長的文字
> -   **LoadingIndicator**：確保使用 `try-finally` 來關閉 loading

> [!TIP]
>
> -   組合使用這三個組件可以提供完整的使用者體驗
> -   所有組件都支援深色模式，無需額外配置
> -   使用 TypeScript 可以獲得完整的類型提示

---

## 故障排除 (Troubleshooting)

### Error: No PrimeVue Toast provided!

如果你看到這個錯誤 `Error: No PrimeVue Toast provided!`，通常是因為錯誤地匯入了 PrimeVue 的 `useToast`。

**問題原因**：
Vue 組件中錯誤地使用了 `import { useToast } from "primevue/usetoast"`。

**解決方法**：
請使用專案自訂的 composable：

```typescript
// ❌ 錯誤
import { useToast } from "primevue/usetoast";

// ✅ 正確
import { useToast } from "@/composables/useToast";
```

此外，PrimeVue 的 `useToast` 使用 `toast.add()`，而自訂的 composable 使用 `toast.success()`、`toast.error()` 等方法，API 也不相容。

### Toast 沒出現

如果呼叫了 `toast.success()` 但畫面沒反應：

1. 檢查 `App.vue` 是否有加入 `<ToastNotification ref="toastRef" />`
2. 檢查 `App.vue` 的 `onMounted` 是否有初始化 `setToastRef(toastRef.value)`
3. 檢查 Console 是否有錯誤訊息

---

## 相關文檔

-   [安裝 UI 組件 Workflow](../../workflows/add-ui-components.md)
-   [錯誤處理規範](./error-handling.md)
-   [PrimeVue 文檔](https://primevue.org/)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
