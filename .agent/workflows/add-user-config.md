---
description: 在專案中安裝使用者設定功能 (Frontend + Backend)
---

# 安裝使用者設定功能 (User Configuration)

本流程將引導你在前端 (Vue) 和後端 (Express) 專案中安裝「使用者設定」功能。此功能允許使用者儲存跨設備同步的偏好設定（如通知開關、預設市場等）。

## 預先準備

1.  專案必須已安裝 **Axios** (參考 `/setup-client`)。
2.  專案必須已安裝 **Authentication** 功能 (參考 `/add-auth-frontend` 和 `/add-auth-backend`)，因為使用者設定通常依賴 `userId`。
3.  後端必須已連接 **MongoDB**。
4.  確保 `.agent/templates` 目錄中存在相關模板檔案。

## 步驟 1: 複製前端檔案

將以下檔案從模板目錄複製到前端專案：

### 1.1 複製 Composables

```powershell
Copy-Item ".agent/templates/composables/useUserConfig.ts" "client/src/composables/useUserConfig.ts"
```

### 1.2 複製類型定義 (Types)

```powershell
Copy-Item ".agent/templates/types/IUserConfig.ts" "client/src/types/IUserConfig.ts"
```

如果 `client/src/types/config.ts` 已存在，你可以選擇將 `IUserConfig` 介面合併到該檔案中，或者直接使用新的 `IUserConfig.ts`。建議使用獨立檔案以保持清晰。

## 步驟 2: 複製後端檔案

將以下檔案從模板目錄複製到後端專案：

### 2.1 複製 Mongoose Model

```powershell
New-Item -ItemType Directory -Force -Path "server/src/models"
Copy-Item ".agent/templates/server/models/UserConfig.ts" "server/src/models/UserConfig.ts"
```

### 2.2 複製 Service

```powershell
New-Item -ItemType Directory -Force -Path "server/src/services/config"
Copy-Item ".agent/templates/server/services/UserConfigService.ts" "server/src/services/config/UserConfigService.ts"
```

### 2.3 複製 Route

```powershell
New-Item -ItemType Directory -Force -Path "server/src/routes"
Copy-Item ".agent/templates/server/routes/userConfig.ts" "server/src/routes/userConfig.ts"
```

## 步驟 3: 註冊後端路由

編輯 `server/src/routes/index.ts` (或其他路由進入點)，註冊新的路由。

1.  開啟 `server/src/routes/index.ts`。
2.  加入 import：
    ```typescript
    import userConfigRoutes from "./userConfig";
    ```
3.  註冊路由 (建議使用 `/user-config` 或 `/config`)：
    ```typescript
    router.use("/user-config", userConfigRoutes);
    ```

## 步驟 4: 驗證安裝

完成上述步驟後，請執行以下檢查：

1.  **後端測試**:

    -   啟動後端伺服器。
    -   使用 Postman 或 Curl 測試 `GET /api/user-config` (需帶 Authentication Token)。
    -   確認是否回傳預設的使用者設定。

2.  **前端測試**:
    -   在 Vue 組件中 import `useUserConfig`。
    -   呼叫 `getConfig()` 並觀察是否能成功取得資料。

## 相關文件

-   詳細使用規範與 API 說明，請參考 `.agent/standards/frontend/user-config.md`。
