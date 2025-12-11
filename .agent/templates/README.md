# Templates 目錄

此目錄包含可重用的程式碼模板，用於在新專案中快速安裝功能。

---

## 目錄結構

```
templates/
├── components/ui/          # UI 組件模板
│   ├── ConfirmationDialog.vue
│   ├── ToastNotification.vue
│   ├── LoadingIndicator.vue
│   └── index.ts
├── composables/            # Composables 模板
│   ├── useConfirmDialog.ts
│   ├── useToast.ts
│   ├── useLocalSettings.ts
│   ├── useTheme.ts
│   ├── useLanguage.ts
│   ├── useErrorHandler.ts
│   └── useAuth.ts
├── stores/                 # Pinia Stores 模板
│   └── authStore.ts
└── types/                  # 類型定義模板
    └── ILocalSettings.ts
```

---

## 使用方式

這些模板檔案會被 workflows 使用，在新專案中安裝功能時自動複製。

### UI 組件

使用 `/add-ui-components` workflow 安裝：

```powershell
# 複製 UI 組件
Copy-Item ".agent/templates/components/ui/*" "client/src/components/ui/"

# 複製相關 composables
Copy-Item ".agent/templates/composables/useConfirmDialog.ts" "client/src/composables/"
Copy-Item ".agent/templates/composables/useToast.ts" "client/src/composables/"
```

### 主題與語言切換

使用 `/add-theme-language` workflow 安裝：

```powershell
# 複製類型定義
Copy-Item ".agent/templates/types/ILocalSettings.ts" "client/src/types/"

# 複製 composables
Copy-Item ".agent/templates/composables/useLocalSettings.ts" "client/src/composables/"
Copy-Item ".agent/templates/composables/useTheme.ts" "client/src/composables/"
Copy-Item ".agent/templates/composables/useLanguage.ts" "client/src/composables/"
```

---

## 維護

### 更新模板

當原始檔案有重要更新時，需要同步更新模板：

```powershell
# 更新 UI 組件模板
Copy-Item "client/src/components/ui/ConfirmationDialog.vue" ".agent/templates/components/ui/" -Force

# 更新 composables 模板
Copy-Item "client/src/composables/useTheme.ts" ".agent/templates/composables/" -Force
```

### 新增模板

要新增新的模板檔案：

1. 將檔案放在對應的目錄下
2. 更新相關的 workflow 文件
3. 更新此 README

---

## 注意事項

> [!IMPORTANT]
>
> -   模板檔案應該是**通用的**、**可重用的**
> -   避免包含專案特定的邏輯或配置
> -   保持模板檔案與原始檔案同步

> [!TIP]
>
> -   定期檢查模板是否需要更新
> -   在 commit 時一併更新相關模板

---

## 相關 Workflows

-   [/add-ui-components](../workflows/add-ui-components.md) - 安裝 UI 組件
-   [/add-theme-language](../workflows/add-theme-language.md) - 安裝主題與語言切換功能
