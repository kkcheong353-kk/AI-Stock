# 使用者設定 (User Configuration)

本文檔說明如何在專案中實作與管理「使用者設定」。

## 核心概念

**User Config** 是儲存在後端資料庫的設定，這類設定通常具備「業務邏輯重要性」或需要「跨平台同步」。

> [!IMPORTANT] > **區分 User Config 與 Local Settings**
>
> -   **Local Settings**: 純 UI 偏好，如「深色模式」、「語言」、「側邊欄收折」。這類設定與裝置特性有關，通常儲存在瀏覽器 `localStorage`，不需後端同步。（請參考 `theme-language.md`）
> -   **User Config**: 帳號行為設定，如「隱私設定」、「通知開關」、「行銷信訂閱」、「預設收貨地址」。這類設定跟隨帳號，必須儲存在資料庫。

## 基礎結構 (Base Structure)

通用模板提供了一個適合擴充的基礎結構，預設範例包含了隱私與通知設定：

```typescript
interface IUserConfig {
    userId: string;

    // 隱私設定 (Privacy) - 適合 Server 端儲存
    privacy: {
        isPublicProfile: boolean; // 是否公開個人檔案
        showOnlineStatus: boolean; // 是否顯示上線狀態
    };

    // 通知設定 (Notifications) - 適合 Server 端儲存
    notifications: {
        email: boolean; // Email 通知開關
        push: boolean; // 推播通知開關
        marketingEmails: boolean; // 行銷信訂閱
    };
}
```

## 如何擴充 (Extension Guide)

### 1. 定義新的設定區塊

假設你的專案是一個電商網站，需要儲存使用者的「購物偏好」。

#### 修改後端 Model (`server/src/models/UserConfig.ts`)

```typescript
const UserConfigSchema = new Schema(
    {
        // ... 基礎欄位

        // [NEW] 新增電商特定設定
        shoppingPreferences: {
            defaultCurrency: { type: String, default: "TWD" },
            defaultPaymentParams: {
                saveCard: { type: Boolean, default: true },
            },
        },
    },
    { strict: false }
);
```

#### 修改初始值 (`server/src/services/config/UserConfigService.ts`)

```typescript
static async createDefaultUserConfig(userId: string): Promise<IUserConfig> {
    const defaultConfig = new UserConfig({
        userId: new mongoose.Types.ObjectId(userId),
        privacy: { /* ... */ },
        notifications: { /* ... */ },

        // [NEW] 初始化新欄位
        shoppingPreferences: {
            defaultCurrency: 'TWD',
            defaultPaymentParams: { saveCard: true }
        }
    });
    return await defaultConfig.save();
}
```

#### 修改前端 Type (`client/src/types/IUserConfig.ts`)

```typescript
export interface IUserConfig {
    // ...
    shoppingPreferences: {
        defaultCurrency: string;
        defaultPaymentParams: {
            saveCard: boolean;
        };
    };
}
```

## 前端使用範例

### `useUserConfig` Composable

`useUserConfig` 提供了 `getConfig` 和 `updateConfig` 方法，會自動處理 Loading 狀態與錯誤處理。

```typescript
<script setup lang="ts">
import { useUserConfig } from '@/composables/useUserConfig';

const { config, updateConfig, isLoading } = useUserConfig();

// 載入設定
await getConfig();

// 更新隱私設定
const updatePrivacy = async () => {
    if (!config.value) return;

    await updateConfig({
        privacy: {
            ...config.value.privacy,
            isPublicProfile: true
        }
    });
};
</script>
```

## API 端點

-   `GET /api/user-config`: 取得完整設定
-   `PUT /api/user-config`: 更新設定 (支援 Partial Update)
    -   Body: `{ "privacy": { "isPublicProfile": true } }`
    -   注意：視後端實作而定，可能需要傳遞完整的子物件，或使用 Dot Notation 更新。模板預設的 `updateUserConfig` 使用 `{ $set: updates }`，若只傳部分 nest object 建議在前端先合併，或在後端改用 Dot Notation 處理。
