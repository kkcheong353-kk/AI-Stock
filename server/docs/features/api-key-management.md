# API Key 管理系統

## 功能概述

API Key 管理系統提供了統一的介面來管理多個 AI 模型供應商和數據供應商的 API Keys，支援角色導向的智能選擇、自動故障轉移和負載均衡。

## 核心功能

### 1. 多 Provider 支援

**LLM Providers**:

-   Google (Gemini)
-   DeepSeek
-   OpenAI
-   Anthropic

**Data Providers**:

-   Alpha Vantage
-   Yahoo Finance

### 2. 角色導向選擇

系統支援兩種 LLM 角色：

-   **Quick Thinking (快速思考)**: 用於快速分析，較低的 temperature
-   **Deep Thinking (深度思考)**: 用於深入分析，較高的 temperature

每個 API Key 可以被分配到一個或多個角色，系統會根據請求的角色自動選擇合適的 Key。

### 3. 智能選擇邏輯

系統在選擇 API Key 時會進行多重篩選：

1. ✅ **角色匹配**: Key 的 `roles` 陣列包含請求的角色
2. ✅ **啟用狀態**: `isActive === true`
3. ✅ **錯誤限制**: `errorCount < 5`
4. ✅ **用量限制**: 未超過 `dailyLimit`

通過篩選的 Keys 會使用 Round-robin 策略進行輪詢。

### 4. 自動故障轉移

當某個 API Key 失敗時，系統會：

1. 記錄錯誤次數 (`errorCount++`)
2. 自動切換到下一個可用的 Key
3. 支援跨 Provider 的智能切換
4. 當錯誤次數達到閾值時自動停用該 Key

### 5. 參數繼承

每個 Key 可以自訂 LLM 參數，也可以使用角色預設值：

```typescript
// 優先級: Key 自訂參數 > Role 預設參數
temperature: key.llmConfig?.temperature ?? roleDefaults[role].temperature;
maxOutputTokens: key.llmConfig?.maxOutputTokens ?? roleDefaults[role].maxOutputTokens;
```

## 使用方式

### 後端使用

#### 獲取 LLM Key

```typescript
import { ApiKeyManager } from "@/services/config/ApiKeyManager";

// 獲取 Quick Thinking 角色的 Key
const quickKey = await ApiKeyManager.getNextLLMKey("quick");
// 返回: { key, provider, model, llmConfig, ... }

// 獲取 Deep Thinking 角色的 Key
const deepKey = await ApiKeyManager.getNextLLMKey("deep");
```

#### 獲取 Data API Key

```typescript
// 獲取 Alpha Vantage Key
const dataKey = await ApiKeyManager.getNextDataKey("alphaVantage");
```

#### 追蹤使用情況

```typescript
// 增加使用次數
await ApiKeyManager.incrementUsage("llm", keyId);

// 報告無效 Key
await ApiKeyManager.reportInvalidKey("llm", keyId);

// 停用 Key
await ApiKeyManager.deactivateKey("llm", keyId);
```

### 前端管理

管理員可以透過設定頁面 (`SettingsPage.vue`) 管理 API Keys：

1. **新增 Key**: 選擇 Provider、輸入 Key、指定模型和角色
2. **編輯 Key**: 修改模型、角色、備註
3. **啟用/停用**: 切換 Key 的啟用狀態
4. **刪除 Key**: 移除不需要的 Key

## 配置選項

### LLM API Key 配置

| 欄位                        | 類型     | 必填 | 說明                                             |
| --------------------------- | -------- | ---- | ------------------------------------------------ |
| `provider`                  | string   | 是   | Provider 名稱 (google/deepseek/openai/anthropic) |
| `key`                       | string   | 是   | API Key                                          |
| `model`                     | string   | 是   | 模型名稱 (如 gemini-2.0-flash-exp)               |
| `roles`                     | string[] | 是   | 角色陣列 (quick/deep)                            |
| `llmConfig.temperature`     | number   | 否   | 溫度參數 (0-1)                                   |
| `llmConfig.maxOutputTokens` | number   | 否   | 最大輸出 Token 數                                |
| `isActive`                  | boolean  | 是   | 是否啟用                                         |
| `dailyLimit`                | number   | 否   | 每日使用限制                                     |
| `notes`                     | string   | 否   | 備註                                             |

### Data API Key 配置

| 欄位         | 類型    | 必填 | 說明                                      |
| ------------ | ------- | ---- | ----------------------------------------- |
| `provider`   | string  | 是   | Provider 名稱 (alphaVantage/yahooFinance) |
| `key`        | string  | 是   | API Key                                   |
| `isActive`   | boolean | 是   | 是否啟用                                  |
| `dailyLimit` | number  | 否   | 每日使用限制                              |
| `notes`      | string  | 否   | 備註                                      |

### Role 預設參數

```typescript
llmRoleDefaults: {
  quick: {
    temperature: 0.3,
    maxOutputTokens: 8192
  },
  deep: {
    temperature: 0.7,
    maxOutputTokens: 8192
  }
}
```

## API 端點

### 獲取 API Keys

```http
GET /api/app-config/api-keys
Authorization: Bearer <token>
```

**回應**:

```json
{
    "llm": [
        {
            "_id": "...",
            "provider": "google",
            "model": "gemini-2.0-flash-exp",
            "roles": ["quick", "deep"],
            "key": "***...***",
            "isActive": true,
            "usageCount": 42,
            "errorCount": 0
        }
    ],
    "data": [
        {
            "_id": "...",
            "provider": "alphaVantage",
            "key": "***...***",
            "isActive": true,
            "usageCount": 15
        }
    ]
}
```

### 新增 API Key

```http
POST /api/app-config/api-keys
Authorization: Bearer <token>
Content-Type: application/json

{
  "keyType": "llm",
  "provider": "google",
  "key": "your-api-key",
  "model": "gemini-2.0-flash-exp",
  "roles": ["quick", "deep"],
  "notes": "Production key"
}
```

### 更新 API Key

```http
PUT /api/app-config/api-keys/:keyId
Authorization: Bearer <token>
Content-Type: application/json

{
  "keyType": "llm",
  "model": "gemini-2.5-flash-lite",
  "roles": ["quick"],
  "notes": "Updated model"
}
```

### 刪除 API Key

```http
DELETE /api/app-config/api-keys/:keyId?keyType=llm
Authorization: Bearer <token>
```

## 注意事項

### 安全性

1. ⚠️ **Key 遮蔽**: 前端顯示的 Key 會被遮蔽 (只顯示前後幾個字元)
2. ⚠️ **Admin Only**: 只有管理員可以管理 API Keys
3. ⚠️ **HTTPS**: 生產環境必須使用 HTTPS 傳輸
4. ⚠️ **環境變數**: 敏感 Keys 建議使用環境變數

### 最佳實踐

1. ✅ **多 Key 配置**: 為每個角色配置至少 2 個 Key 以確保高可用性
2. ✅ **監控用量**: 定期檢查 `usageCount` 和 `errorCount`
3. ✅ **設定限制**: 為每個 Key 設定 `dailyLimit` 避免超額使用
4. ✅ **備註說明**: 為每個 Key 添加清楚的備註說明用途

### 故障排除

**問題**: Key 一直失敗

-   檢查 `errorCount` 是否超過閾值
-   驗證 Key 是否有效
-   確認 Provider 服務是否正常

**問題**: 沒有可用的 Key

-   檢查是否有 Key 被標記為 `isActive: true`
-   確認 Key 的 `roles` 包含請求的角色
-   檢查是否所有 Key 都達到 `dailyLimit`

## 資料遷移

如果從舊版本升級，需要執行遷移腳本：

```bash
npx ts-node --transpile-only server/scripts/migrate-api-keys.ts
```

此腳本會將舊的 `apiKeys.google` 和 `apiKeys.alphaVantage` 遷移到新的結構。

## 相關文檔

-   [API Key 系統架構](../architecture/api-key-system.md)
-   [AppConfig API](../api/app-config.md)
-   [設定頁面組件](../../../client/docs/components/settings-page.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
