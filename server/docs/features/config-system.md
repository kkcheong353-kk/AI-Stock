# 配置系統

## 概述

Trading Agent 的配置系統採用**資料庫驅動**的動態配置架構,支援即時更新而無需重啟伺服器。

配置系統分為兩個層級:

1. **市場配置 (MarketSettings)**: 全域市場配置,由管理員管理
2. **使用者配置 (UserConfig)**: 個人化配置,每個使用者獨立

## 市場配置 (MarketSettings)

### 概述

MarketSettings 儲存所有市場的配置資訊,支援動態新增、修改市場類型。系統會自動初始化預設市場配置 (US, HK, CN, TW, JP, KR, Crypto, Commodity)。

### 資料模型

```typescript
// server/src/models/MarketSettings.ts

export interface IMarketConfig {
    code: string; // 市場代碼 (e.g., "US", "HK")
    name: string; // 顯示名稱 (e.g., "美股")
    nameEn: string; // 英文名稱 (e.g., "US Stock")
    enabled: boolean; // 是否啟用
    priority: number; // 排序優先級
    aliases: string[]; // 別名

    // 交易時間配置
    tradingHours: {
        open: string; // 開盤時間 (HH:mm)
        close: string; // 收盤時間 (HH:mm)
        timezone: string; // 時區 (e.g., "America/New_York")
        preMarketStart?: string; // 盤前開始時間
        postMarketEnd?: string; // 盤後結束時間
        is24x7: boolean; // 是否 24/7 交易
    };

    // 股票代碼配置
    symbolConfig: {
        suffix: string; // 後綴 (e.g., ".HK")
        validationPattern: string; // 驗證正則表達式
        validationMessage: string; // 驗證錯誤訊息
        example: string; // 範例代碼
    };

    // UI 配置
    uiConfig: {
        severity: string; // PrimeVue severity (success/warning/info)
        icon?: string; // 圖示
        color?: string; // 顏色
    };

    // 其他配置
    currency: string; // 貨幣 (e.g., "USD")
    exchanges: string[]; // 交易所列表
    category: string; // 類別 (stock/commodity/crypto)
}

export interface IMarketSettings extends Document {
    markets: IMarketConfig[]; // 市場配置陣列
    updatedAt: Date;
}
```

### 服務層 (MarketConfigService)

系統提供 `MarketConfigService` 來管理市場配置,並實現記憶體快取以提升效能。

```typescript
// server/src/services/MarketConfigService.ts

class MarketConfigService {
    private cache: Map<string, IMarketConfig> = new Map();
    private lastFetch: Date | null = null;
    private readonly CACHE_TTL = 5 * 60 * 1000; // 5 分鐘

    // 取得所有市場配置
    async getAllMarkets(): Promise<IMarketConfig[]>;

    // 取得特定市場配置
    async getMarketConfig(marketCode: string): Promise<IMarketConfig | null>;

    // 刷新快取
    refreshCache(): void;
}
```

### 市場階段判斷

系統會根據市場配置動態判斷當前市場階段:

```typescript
// server/src/utils/marketConfigHelper.ts

export async function getMarketPhase(marketType: string, analysisTime: Date): Promise<MarketContext> {
    // 1. 從 MarketConfigService 取得市場配置
    const marketConfig = await marketConfigService.getMarketConfig(marketType);

    // 2. 根據配置判斷市場階段
    const phase = determineMarketPhase(analysisTime, marketConfig);

    // 3. 回傳完整的市場上下文
    return {
        marketType,
        phase, // "pre-market" | "intraday" | "post-market" | "closed"
        tradingDate,
        marketDate,
        config: marketConfig,
        // ...
    };
}
```

**重要變更**: `getMarketPhase` 現在是**非同步函數**,必須使用 `await` 呼叫。

### API 端點

#### GET /api/markets

取得所有啟用的市場配置 (需認證,一般使用者可存取)

**回應**:

```json
{
    "success": true,
    "data": {
        "markets": [
            {
                "code": "US",
                "name": "美股",
                "nameEn": "US Stock",
                "enabled": true,
                "symbolConfig": {
                    "validationPattern": "^[A-Z]{1,5}$",
                    "validationMessage": "請輸入 1-5 個大寫英文字母",
                    "example": "AAPL"
                },
                "uiConfig": {
                    "severity": "success"
                }
            }
        ]
    }
}
```

#### GET /api/admin/markets

取得所有市場配置 (需認證, Admin 權限)

#### PUT /api/admin/markets

更新市場配置 (需認證, Admin 權限)

**請求**:

```json
{
    "markets": [
        {
            "code": "US",
            "name": "美股",
            "enabled": true
            // ... 其他欄位
        }
    ]
}
```

**注意**: 更新後會自動刷新 `MarketConfigService` 的快取。

## 使用者配置 (UserConfig)

### 資料模型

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
        defaultMarket: string; // 預設市場 (現為 string 而非 enum)
        language: string; // 語言
        theme: string; // 主題
    };

    updatedAt: Date;
}
```

### API 端點

#### GET /api/user-config

取得使用者配置 (需認證)

#### PUT /api/user-config

更新使用者配置 (需認證)

詳細說明請參考 [配置 API](../api/config.md)

## 環境變數

系統也支援透過環境變數配置:

```bash
# MongoDB
MONGODB_URI=mongodb://localhost:27017/trading-agent

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m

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
2. **市場配置** (MarketSettings) - 次優先順序
3. **環境變數** - 最低優先順序

## 快取機制

### 市場配置快取

`MarketConfigService` 實現了記憶體快取:

-   **快取時間**: 5 分鐘
-   **自動刷新**: 當市場配置更新時自動刷新
-   **快取鍵**: 市場代碼 (e.g., "US", "HK")

### 快取失效策略

-   管理員更新市場配置時,呼叫 `marketConfigService.refreshCache()`
-   快取過期時,自動從資料庫重新載入

## 遷移指南

### 從硬編碼配置遷移

系統已從硬編碼的 `marketConfigs.ts` 遷移至資料庫驅動:

**舊方式** (已移除):

```typescript
import { MARKET_CONFIGS } from "@/config/marketConfigs";
const config = MARKET_CONFIGS[MarketType.US];
```

**新方式**:

```typescript
import { marketConfigService } from "@/services/MarketConfigService";
const config = await marketConfigService.getMarketConfig("US");
```

### MarketType 型別變更

`MarketType` 從 enum 改為 string:

**舊方式** (已移除):

```typescript
export const MarketType = {
    US: "US",
    HK: "HK",
    // ...
} as const;
```

**新方式**:

```typescript
export type MarketType = string; // 支援動態市場代碼
```

## 相關文檔

-   [配置 API](../api/config.md) - API 端點詳細說明
-   [MarketSettings Model](../architecture/data-models.md#marketsettings) - 資料模型說明
-   [UserConfig Model](../architecture/data-models.md#userconfig) - 資料模型說明
-   [快取系統](./cache-system.md) - 快取機制說明

## 版本歷史

| 版本 | 日期       | 說明                                | 作者 |
| ---- | ---------- | ----------------------------------- | ---- |
| 3.0  | 2025-12-09 | 重構為資料庫驅動的動態配置系統      | -    |
| 2.0  | 2025-12-09 | 更新為新的 Admin API 結構           | -    |
| 1.0  | 2025-12-09 | 初始版本 (使用硬編碼 marketConfigs) | -    |
