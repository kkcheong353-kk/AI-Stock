# API Key 系統架構

## 概述

API Key 系統採用分層架構設計，提供統一的 Key 管理介面，支援多 Provider、角色導向選擇和智能故障轉移。

## 核心組件

### 1. 資料模型 (AppConfig)

**位置**: [`server/src/models/AppConfig.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/models/AppConfig.ts)

**結構**:

```typescript
interface IAppConfig {
    apiKeys: {
        llm: ILLMApiKeyConfig[]; // LLM Provider Keys
        data: IDataApiKeyConfig[]; // Data Provider Keys
    };
    llmRoleDefaults: {
        quick: { temperature: number; maxOutputTokens: number };
        deep: { temperature: number; maxOutputTokens: number };
    };
    // ... 其他配置
}
```

**LLM Key 結構**:

```typescript
interface ILLMApiKeyConfig {
    _id?: ObjectId;
    key: string; // API Key
    provider: "google" | "deepseek" | "openai" | "anthropic";
    model: string; // 模型名稱
    llmConfig?: {
        temperature?: number;
        maxOutputTokens?: number;
    };
    roles: ("quick" | "deep")[]; // 支援的角色
    isActive: boolean; // 啟用狀態
    usageCount: number; // 使用次數
    dailyLimit?: number; // 每日限制
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number; // 錯誤次數
    notes?: string;
}
```

### 2. API Key Manager

**位置**: [`server/src/services/config/ApiKeyManager.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/config/ApiKeyManager.ts)

**職責**:

-   統一的 Key 獲取介面
-   智能選擇邏輯
-   Round-robin 輪詢
-   使用追蹤
-   錯誤處理

**核心方法**:

```typescript
class ApiKeyManager {
    // 獲取 LLM Key (支援角色選擇)
    static async getNextLLMKey(role: "quick" | "deep"): Promise<ILLMApiKeyConfig>;

    // 獲取 Data API Key
    static async getNextDataKey(provider: string): Promise<IDataApiKeyConfig>;

    // 增加使用次數
    static async incrementUsage(keyType: "llm" | "data", keyId: string): Promise<void>;

    // 報告無效 Key
    static async reportInvalidKey(keyType: "llm" | "data", keyId: string): Promise<void>;

    // 停用 Key
    static async deactivateKey(keyType: "llm" | "data", keyId: string): Promise<void>;
}
```

### 3. LLM Provider Factory

**位置**: [`server/src/config/llmConfigs.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/config/llmConfigs.ts)

**職責**:

-   根據 Provider 創建對應的 LLM 實例
-   參數配置和繼承
-   統一的 LLM 介面

**Provider 映射**:

```typescript
class LLMProviderFactory {
    static createInstance(keyConfig: ILLMApiKeyConfig, roleDefaults: any) {
        switch (keyConfig.provider) {
            case "google":
                return new ChatGoogleGenerativeAI({
                    apiKey: keyConfig.key,
                    model: keyConfig.model,
                    temperature: keyConfig.llmConfig?.temperature ?? roleDefaults.temperature,
                    maxOutputTokens: keyConfig.llmConfig?.maxOutputTokens ?? roleDefaults.maxOutputTokens,
                });

            case "deepseek":
                return new ChatOpenAI({
                    apiKey: keyConfig.key,
                    model: keyConfig.model,
                    temperature: keyConfig.llmConfig?.temperature ?? roleDefaults.temperature,
                    maxTokens: keyConfig.llmConfig?.maxOutputTokens ?? roleDefaults.maxOutputTokens,
                    configuration: {
                        baseURL: "https://api.deepseek.com",
                    },
                });

            case "openai":
                return new ChatOpenAI({
                    apiKey: keyConfig.key,
                    model: keyConfig.model,
                    temperature: keyConfig.llmConfig?.temperature ?? roleDefaults.temperature,
                    maxTokens: keyConfig.llmConfig?.maxOutputTokens ?? roleDefaults.maxOutputTokens,
                });

            // ... 其他 Providers
        }
    }
}
```

### 4. App Config Service

**位置**: [`server/src/services/config/AppConfigService.ts`](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/config/AppConfigService.ts)

**職責**:

-   配置的 CRUD 操作
-   API Key 管理 API
-   配置驗證

## 資料流

### LLM Key 選擇流程

```mermaid
graph TD
    A[createQuickThinkingLLM] --> B[ApiKeyManager.getNextLLMKey role=quick]
    C[createDeepThinkingLLM] --> D[ApiKeyManager.getNextLLMKey role=deep]

    B --> E{篩選 Keys}
    D --> E

    E --> F[roles 包含 quick/deep]
    E --> G[isActive = true]
    E --> H[errorCount < 5]
    E --> I[未超過 dailyLimit]

    F & G & H & I --> J[Round-robin 選擇]

    J --> K[回傳 Key + Provider + Model + 參數]

    K --> L[LLMProviderFactory.createInstance]

    L --> M{Provider?}
    M -->|google| N[ChatGoogleGenerativeAI]
    M -->|deepseek| O[ChatOpenAI + baseURL]
    M -->|openai| P[ChatOpenAI]
```

### API Key 使用流程

```mermaid
sequenceDiagram
    participant Executor as Analysis Executor
    participant LLMConfig as llmConfigs
    participant Manager as ApiKeyManager
    participant Config as AppConfig (DB)
    participant Factory as LLMProviderFactory
    participant LLM as LLM Instance

    Executor->>LLMConfig: createQuickThinkingLLM()
    LLMConfig->>Manager: getNextLLMKey('quick')
    Manager->>Config: 查詢 AppConfig
    Config-->>Manager: apiKeys.llm[]

    Manager->>Manager: 篩選符合條件的 Keys
    Manager->>Manager: Round-robin 選擇
    Manager-->>LLMConfig: 返回 Key Config

    LLMConfig->>Factory: createInstance(keyConfig, roleDefaults)
    Factory->>Factory: 參數繼承
    Factory-->>LLMConfig: LLM Instance

    LLMConfig-->>Executor: LLM Instance
    Executor->>LLM: invoke(prompt)

    alt 成功
        LLM-->>Executor: Response
        Executor->>Manager: incrementUsage(keyId)
    else 失敗
        LLM-->>Executor: Error
        Executor->>Manager: reportInvalidKey(keyId)
        Manager->>Config: errorCount++
    end
```

## 智能選擇邏輯

### 篩選條件

```typescript
const availableKeys = config.apiKeys.llm.filter((key) => {
    // 1. 角色匹配
    if (!key.roles.includes(role)) return false;

    // 2. 啟用狀態
    if (!key.isActive) return false;

    // 3. 錯誤限制
    if (key.errorCount >= 5) return false;

    // 4. 用量限制
    if (key.dailyLimit && key.usageCount >= key.dailyLimit) return false;

    return true;
});
```

### Round-robin 實作

```typescript
// 使用 lastUsedAt 實現 Round-robin
const sortedKeys = availableKeys.sort((a, b) => {
    const aTime = a.lastUsedAt?.getTime() || 0;
    const bTime = b.lastUsedAt?.getTime() || 0;
    return aTime - bTime; // 最久未使用的排在前面
});

const selectedKey = sortedKeys[0];
```

### 參數繼承

```typescript
const temperature = key.llmConfig?.temperature ?? roleDefaults[role].temperature;
const maxOutputTokens = key.llmConfig?.maxOutputTokens ?? roleDefaults[role].maxOutputTokens;
```

## 故障轉移機制

### 錯誤處理流程

```mermaid
graph TD
    A[LLM 調用失敗] --> B{錯誤類型}
    B -->|API_KEY_INVALID| C[reportInvalidKey]
    B -->|RATE_LIMIT| D[incrementUsage]
    B -->|其他錯誤| E[記錄日誌]

    C --> F[errorCount++]
    F --> G{errorCount >= 5?}
    G -->|是| H[自動停用 Key]
    G -->|否| I[保持啟用]

    H --> J[切換到下一個 Key]
    I --> J

    J --> K[重試請求]
```

### 自動恢復

系統支援自動恢復機制：

1. **每日重置**: `lastResetAt` 記錄上次重置時間
2. **錯誤清零**: 可以手動或定時清零 `errorCount`
3. **重新啟用**: 管理員可以手動重新啟用被停用的 Key

## 擴展性

### 新增 Provider

1. 在 `ILLMApiKeyConfig` 的 `provider` 類型中添加新 Provider
2. 在 `LLMProviderFactory` 中添加對應的實例化邏輯
3. 更新前端的 Provider 選項列表

### 新增角色

1. 在 `llmRoleDefaults` 中定義新角色的預設參數
2. 更新 `roles` 類型定義
3. 在 `ApiKeyManager.getNextLLMKey` 中支援新角色

## 安全考量

### 1. Key 加密

-   ⚠️ **當前**: Keys 以明文儲存在 MongoDB
-   ✅ **建議**: 使用加密儲存敏感資料

### 2. 存取控制

-   ✅ **Admin Only**: 只有管理員可以管理 Keys
-   ✅ **JWT 驗證**: 所有 API 端點都需要有效的 JWT Token

### 3. Key 遮蔽

```typescript
// 前端顯示時遮蔽 Key
const maskedKey = key.length > 10 ? `${key.substring(0, 4)}...${key.substring(key.length - 4)}` : "***";
```

## 效能考量

### 1. 快取策略

-   AppConfig 在記憶體中快取
-   減少資料庫查詢次數

### 2. 索引優化

```typescript
// MongoDB 索引
AppConfigSchema.index({ "apiKeys.llm._id": 1 });
AppConfigSchema.index({ "apiKeys.data._id": 1 });
```

## 技術決策

### 為什麼使用單一 AppConfig 文檔?

**優點**:

-   ✅ 原子性操作
-   ✅ 簡化查詢
-   ✅ 易於備份和恢復

**缺點**:

-   ⚠️ 文檔大小限制 (MongoDB 16MB)
-   ⚠️ 併發更新可能衝突

### 為什麼分離 LLM 和 Data Keys?

**理由**:

-   ✅ 不同的欄位需求
-   ✅ 更清晰的類型定義
-   ✅ 避免欄位冗餘

## 相關文檔

-   [API Key 管理功能](../features/api-key-management.md)
-   [AppConfig Model](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/models/AppConfig.ts)
-   [ApiKeyManager Service](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/config/ApiKeyManager.ts)
-   [LLM Configs](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/config/llmConfigs.ts)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
