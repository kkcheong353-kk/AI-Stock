# 應用程式設定 (App Config)

本文檔說明如何管理全域的「應用程式設定」。這些設定影響整個系統的行為，通常儲存在後端資料庫，並受到嚴格的權限控管 (Admin Only)。

## 核心概念

**App Config** 是系統層級的單例 (Singleton) 設定，不同於個別使用者的 User Config。範例模板提供了最基礎的 `system` 設定 (如維護模式)，並設計為**高度可擴充**，讓你可以根據專案需求在資料庫中儲存任意結構的 Global Settings。

## 架構設計

### 資料結構 (Base Structure)

```typescript
interface IAppConfig {
    // 1. 系統設定 (System) - 這是唯一預設存在的區塊
    system: {
        maintenanceMode: boolean; // 是否開啟維護模式
        minClientVersion: string; // 用於強制更新檢查
        announcement?: string; // 全站公告訊息
    };

    // 其他欄位可動態擴充 (Model 設定為 strict: false)
    [key: string]: any;
}
```

### 可擴充性 (Extensibility)

後端 Mongoose Schema 設定了 `strict: false`，這意味著你可以隨時在程式碼中擴充新的設定區塊，而不需要頻繁修改 Schema 定義。

例如，若你的專案需要「功能開關 (Feature Flags)」，你不需要修改 Model，只需在 Service 的初始值加入，或直接透過 API 更新即可。

#### 擴充範例：Feature Flags

在 `AppConfigService.ts` 的 `createDefaultConfig` 加入初始值：

```typescript
const defaultConfig = new AppConfig({
    system: { ... },
    // [NEW] 擴充新的設定區塊
    features: {
        betaDashboard: false,
        newPaymentFlow: true
    }
});
```

前端 `IAppConfig.ts` 配合更新定義：

```typescript
export interface IAppConfig {
    system: { ... };
    features: {
        betaDashboard: boolean;
        newPaymentFlow: boolean;
    };
}
```

## 使用指南

### 前端 (Admin Dashboard)

使用 `useAppConfig` 進行管理：

```vue
<script setup lang="ts">
import { useAppConfig } from "@/composables/useAppConfig";

const { config, fetchConfig, updateConfig, updateSystemSettings } = useAppConfig();

// 初始化
onMounted(() => fetchConfig());

// 更新系統設定
const toggleMaintenance = async () => {
    await updateSystemSettings({
        maintenanceMode: !config.value.system.maintenanceMode,
    });
};

// 更新擴充設定 (Features)
const toggleBeta = async () => {
    await updateConfig({
        features: {
            ...config.value.features,
            betaDashboard: true,
        },
    });
};
</script>
```

## 安全性

1.  **Admin Only**: 確保後端路由有 `requireRole(["admin"])` 保護。
2.  **避免敏感資料**: App Config 雖然常作為「後台管理」用途，但仍建議**不要**在此儲存高敏感度的 DB 連線字串或加密金鑰。對於 API Keys，若必須儲存，確保 API 回傳時有進行遮罩 (Masking) 處理。
