# 配置系統

## 概述

Trading Agent 的配置系統分為兩個層級:

1. **應用配置 (AppConfig)**: 全域配置,適用於所有使用者
2. **使用者配置 (UserConfig)**: 個人化配置,每個使用者獨立

配置系統支援動態更新,無需重啟伺服器即可生效。

## 應用配置 (AppConfig)

### 配置項目

```typescript
// server/src/models/AppConfig.ts

export interface IAppConfig extends Document {
    // LLM 配置
    MAX_DEBATE_ROUNDS: number; // 多空辯論回合數 (預設: 2)
    MAX_RISK_DEBATE_ROUNDS: number; // 風險辯論回合數 (預設: 1)

    // 市場配置
    markets: {
        US: MarketConfig; // 美股市場配置
        TW: MarketConfig; // 台股市場配置
        HK: MarketConfig; // 港股市場配置
    };

    // 快取配置
    CACHE_USE_PHASE_SEPARATION: boolean; // 是否使用階段分離快取

    updatedAt: Date;
}
```

### 市場配置

每個市場都有獨立的配置:

```typescript
export interface MarketConfig {
    timezone: string; // 時區 (e.g., "America/New_York")
    tradingHours: {
        open: string; // 開盤時間 (e.g., "09:30")
        close: string; // 收盤時間 (e.g., "16:00")
    };
    characteristics: string; // 市場特性描述
}
```

### 取得配置

```typescript
// server/src/config/index.ts

export async function getConfigValue<T>(key: string): Promise<T> {
    const config = await AppConfig.findOne();
    return config?.[key] as T;
}

export async function getMarketConfig(marketType: MarketType): Promise<MarketConfig> {
    const config = await AppConfig.findOne();
    return config?.markets[marketType];
}
```

### 更新配置

**API 端點**: `PUT /api/config/app`

```typescript
// server/src/controllers/configController.ts

export const updateAppConfig = async (req: Request, res: Response) => {
    const updates = req.body;

    const config = await AppConfig.findOne();
    Object.assign(config, updates);
    await config.save();

    res.json({ success: true, data: config });
};
```

## 使用者配置 (UserConfig)

### 配置項目

```typescript
// server/src/models/UserConfig.ts

export interface IUserConfig extends Document {
    userId: ObjectId; // 使用者 ID

    // API Keys
    apiKeys: {
        llm: ApiKeyConfig[]; // LLM API Keys
        alpha_vantage: ApiKeyConfig[]; // Alpha Vantage API Keys
    };

    // 偏好設定
    preferences: {
        defaultMarket: MarketType; // 預設市場
        language: string; // 語言
        theme: string; // 主題
    };

    updatedAt: Date;
}

export interface ApiKeyConfig {
    id: string; // Key ID
    provider: string; // 供應商 (e.g., "openai", "anthropic")
    key: string; // API Key (加密儲存)
    isActive: boolean; // 是否啟用
    lastUsed?: Date; // 最後使用時間
    failCount: number; // 失敗次數
}
```

### 取得使用者配置

**API 端點**: `GET /api/config/user`

```typescript
export const getUserConfig = async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    let config = await UserConfig.findOne({ userId });

    if (!config) {
        // 建立預設配置
        config = new UserConfig({
            userId,
            apiKeys: { llm: [], alpha_vantage: [] },
            preferences: {
                defaultMarket: "US",
                language: "zh-TW",
                theme: "light",
            },
        });
        await config.save();
    }

    res.json({ success: true, data: config });
};
```

### 更新使用者配置

**API 端點**: `PUT /api/config/user`

```typescript
export const updateUserConfig = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const updates = req.body;

    const config = await UserConfig.findOne({ userId });
    Object.assign(config, updates);
    await config.save();

    res.json({ success: true, data: config });
};
```

## API Key 管理

使用者可以新增、編輯和刪除 API Keys。詳細說明請參考 [API Key 管理](./api-key-management.md)

## 環境變數

系統也支援透過環境變數配置:

```bash
# MongoDB
MONGODB_URI=mongodb://localhost:27017/trading-agent

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m

# Email
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your-email@example.com
EMAIL_PASS=your-password

# LLM (預設配置)
QUICK_LLM_PROVIDER=openai
QUICK_LLM_MODEL=gpt-4o-mini
DEEP_LLM_PROVIDER=openai
DEEP_LLM_MODEL=gpt-4o

# Alpha Vantage
ALPHA_VANTAGE_API_KEY=your-api-key

# Cache
CACHE_USE_PHASE_SEPARATION=true
```

## 配置優先順序

1. **使用者配置** (UserConfig) - 最高優先順序
2. **應用配置** (AppConfig) - 次優先順序
3. **環境變數** - 最低優先順序

## API 端點

| 端點               | 方法 | 說明           | 認證 | 權限  |
| ------------------ | ---- | -------------- | ---- | ----- |
| `/api/config/app`  | GET  | 取得應用配置   | ✅   | Admin |
| `/api/config/app`  | PUT  | 更新應用配置   | ✅   | Admin |
| `/api/config/user` | GET  | 取得使用者配置 | ✅   | -     |
| `/api/config/user` | PUT  | 更新使用者配置 | ✅   | -     |

詳細 API 文檔請參考 [配置 API](../api/config.md)

## 相關文檔

-   [配置 API](../api/config.md) - API 端點詳細說明
-   [API Key 管理](./api-key-management.md) - API Key 管理功能
-   [AppConfig Model](../architecture/data-models.md#appconfig-model) - 資料模型說明
-   [UserConfig Model](../architecture/data-models.md#userconfig-model) - 資料模型說明

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
