---
description: 在專案中安裝全域應用程式設定功能 (Admin Only)
---

# 安裝 App Config 功能

本流程引導你在專案中安裝「App Config」功能。此功能用於管理全域系統設定、功能開關 (Feature Flags) 以及 API Keys。此功能通常**僅限管理員 (Admin) 存取**。

## 預先準備

1.  專案已安裝 **Authentication** 與 **Roles** (需具備 admin 角色檢查)。
2.  後端已連接 **MongoDB**。
3.  `.agent/templates` 目錄中已存在 App Config 相關模板。

## 步驟 1: 複製檔案

### 1.1 前端檔案

```powershell
Copy-Item ".agent/templates/types/IAppConfig.ts" "client/src/types/IAppConfig.ts"
Copy-Item ".agent/templates/composables/useAppConfig.ts" "client/src/composables/useAppConfig.ts"
```

### 1.2 後端檔案

```powershell
Copy-Item ".agent/templates/server/models/AppConfig.ts" "server/src/models/AppConfig.ts"
New-Item -ItemType Directory -Force -Path "server/src/services/config"
Copy-Item ".agent/templates/server/services/AppConfigService.ts" "server/src/services/config/AppConfigService.ts"
New-Item -ItemType Directory -Force -Path "server/src/routes"
Copy-Item ".agent/templates/server/routes/appConfig.ts" "server/src/routes/appConfig.ts"
```

## 步驟 2: 註冊後端路由

### 2.1 編輯 `server/src/routes/index.ts` (或 admin 路由)

建議將此路由掛載於受保護的 `/admin` 路徑下。

```typescript
import appConfigRoutes from "./appConfig";

// Example 1: 掛載於 /api/app-config (請確保 appConfig 內部有 admin middleware)
router.use("/app-config", appConfigRoutes);

// Example 2: 掛載於 /api/admin/config (推薦)
router.use("/admin/config", appConfigRoutes);
```

### 2.2 確認 Middleware

檢查 `server/src/routes/appConfig.ts` 頂部的 Middleware 設定：

```typescript
router.use(authenticate);
router.use(requireRole(["admin"])); // 確保只有管理員能存取
```

## 步驟 3: 修改前端 Endpoint

如果你的前端 `useAppConfig.ts` 預設 Endpoint 與你的路由註冊位置不符，請修改 `client/src/composables/useAppConfig.ts`：

```typescript
const ENDPOINT = "/api/admin/config"; // 修改為實際路徑
```

## 步驟 4: 擴充設定 (可選)

根據專案需求，你可以編輯 `server/src/models/AppConfig.ts` 和 `client/src/types/IAppConfig.ts` 的 `parameters` 區塊，加入特定的業務參數定義。

## 相關文件

-   詳細使用規範請參考 `.agent/standards/frontend/app-config.md`。
