# 測試腳本撰寫規範

## 概述

本文檔定義了專案中測試腳本的撰寫標準，確保測試腳本的一致性、可維護性和可靠性。

## 基本結構

### 檔案命名

```
test-[功能名稱].ts
```

範例：

-   `test-deepseek.ts` - 測試 DeepSeek Provider
-   `test-yfinance-stock.ts` - 測試 YFinance 股票數據
-   `test-alpha-vantage.ts` - 測試 Alpha Vantage 整合

### 檔案頭部註釋

```typescript
// 測試 [功能描述]
// npx ts-node -r tsconfig-paths/register scripts/test-[名稱].ts
```

**重要**: 必須包含執行指令，使用 `-r tsconfig-paths/register` 以支援路徑別名。

## 標準模板

### 基本測試腳本

```typescript
// 測試 [功能描述]
// npx ts-node -r tsconfig-paths/register scripts/test-[名稱].ts

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function test[功能名稱]() {
    console.log("🧪 測試 [功能描述]\n");
    console.log("=".repeat(60));

    try {
        // 連接資料庫（如需要）
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        await mongoose.connect(mongoUri);
        console.log("✅ 資料庫連接成功\n");

        // 測試邏輯
        console.log("📝 測試 1: [測試項目]");
        const start = Date.now();

        // 執行測試
        const result = await someFunction();

        const duration = Date.now() - start;
        console.log(`   結果: ${result}`);
        console.log(`   耗時: ${duration}ms`);
        console.log("   ✅ 測試 1 通過\n");

        // 總結
        console.log("=".repeat(60));
        console.log("🎉 所有測試通過！");
        console.log("=".repeat(60));

    } catch (error: any) {
        console.error("\n❌ 測試失敗:", error.message);

        // 提供具體的錯誤建議
        if (error.message.includes("specific error")) {
            console.log("\n💡 建議:");
            console.log("   1. 檢查 XXX");
            console.log("   2. 確認 YYY");
        }
    } finally {
        // 清理資源
        await mongoose.connection.close();
        console.log("\n🔌 資料庫連接已關閉");
    }
}

// 執行測試
test[功能名稱]().then(() => process.exit(0)).catch(() => process.exit(1));
```

### 使用 Integration 的測試腳本

**重要**: 當測試涉及 integration 層（如 yfinance, alpha_vantage）時，必須在 `finally` 中清理 `globalCache`。

```typescript
// 測試 [Integration 功能描述]
// npx ts-node -r tsconfig-paths/register scripts/test-[名稱].ts

import { yf } from "../src/integrations/yfinance/yfinance_common";
import { globalCache } from "../src/integrations/common/cache";

async function test[功能名稱]() {
    console.log("🧪 測試 [功能描述]\n");
    console.log("=".repeat(60));

    try {
        // 測試邏輯
        const result = await yf.chart("AAPL", { period1: "2024-01-01" });
        console.log("✅ 測試通過");

    } catch (error: any) {
        console.error("❌ 測試失敗:", error.message);
    }
}

// 執行測試並清理快取
test[功能名稱]().finally(() => {
    globalCache.dispose();  // 必須清理 globalCache
});
```

## 重要規範

### 1. 資源清理

#### 資料庫連接

```typescript
try {
    await mongoose.connect(mongoUri);
    // ... 測試邏輯
} finally {
    await mongoose.connection.close();
    console.log("\n🔌 資料庫連接已關閉");
}
```

#### Integration 快取

```typescript
// 方式 1: 在 finally 中清理
test[功能名稱]().finally(() => {
    globalCache.dispose();
});

// 方式 2: 在 try-finally 中清理
try {
    // ... 測試邏輯
} finally {
    globalCache.dispose();
}
```

### 2. 輸出格式

#### 使用 Emoji 增強可讀性

-   🧪 測試開始
-   ✅ 成功
-   ❌ 失敗
-   📝 測試項目
-   📋 參數資訊
-   🔍 查詢/檢查
-   💡 建議
-   🎉 完成
-   🔌 連接/斷開

#### 分隔線

```typescript
console.log("=".repeat(60));
```

#### 測試項目格式

```typescript
console.log("📝 測試 1: [測試描述]");
console.log(`   參數: ${param}`);
console.log(`   結果: ${result}`);
console.log(`   耗時: ${duration}ms`);
console.log("   ✅ 測試 1 通過\n");
```

### 3. 錯誤處理

#### 提供具體建議

```typescript
catch (error: any) {
    console.error("\n❌ 測試失敗:", error.message);

    // 根據錯誤類型提供建議
    if (error.response?.status === 401) {
        console.log("\n💡 API Key 無效，請檢查:");
        console.log("   1. API Key 是否正確");
        console.log("   2. API Key 是否已啟用");
    } else if (error.message?.includes("rate limit")) {
        console.log("\n💡 達到速率限制，請稍後再試");
    } else if (error.code === "ECONNREFUSED") {
        console.log("\n💡 無法連接到服務:");
        console.log("   1. 檢查服務是否運行");
        console.log("   2. 檢查網路連接");
    }
}
```

### 4. 環境變數

```typescript
import * as dotenv from "dotenv";
import path from "path";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

// 使用環境變數
const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
```

### 5. 執行控制

```typescript
// 方式 1: 使用 then/catch
test[功能名稱]()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));

// 方式 2: 在 finally 中清理快取
test[功能名稱]().finally(() => {
    globalCache.dispose();
});

// 方式 3: 組合使用
test[功能名稱]()
    .finally(() => globalCache.dispose())
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
```

## 常見測試場景

### 測試 LLM Provider

```typescript
// 測試 DeepSeek Provider 整合
// npx ts-node -r tsconfig-paths/register scripts/test-deepseek.ts

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";
import { AppConfigService } from "../src/services/config/AppConfigService";
import { LLMProviderFactory } from "../src/config/llmConfigs";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function testDeepSeek() {
    console.log("🧪 測試 DeepSeek Provider 整合\n");
    console.log("=".repeat(60));

    try {
        await mongoose.connect(process.env.MONGODB_URI!);
        console.log("✅ 資料庫連接成功\n");

        const config = await AppConfigService.getConfig();
        const deepseekKeys = config.apiKeys.llm.filter((k) => k.provider === "deepseek" && k.isActive);

        if (deepseekKeys.length === 0) {
            console.log("❌ 未找到啟用的 DeepSeek API Key");
            return;
        }

        const keyConfig = deepseekKeys[0];
        const llm = await LLMProviderFactory.createInstance(keyConfig.provider, {
            model: keyConfig.model,
            temperature: 0.3,
            maxOutputTokens: 8192,
            apiKey: keyConfig.key,
        });

        const response = await llm.invoke("Say 'Hello' in Traditional Chinese.");
        console.log(`   回應: ${response.content}`);
        console.log("   ✅ 測試通過\n");
    } catch (error: any) {
        console.error("\n❌ 測試失敗:", error.message);
    } finally {
        await mongoose.connection.close();
        console.log("\n🔌 資料庫連接已關閉");
    }
}

testDeepSeek()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
```

### 測試 Data Integration

```typescript
// 測試 YFinance 股票數據
// npx ts-node -r tsconfig-paths/register scripts/test-yfinance-stock.ts

import { yf } from "../src/integrations/yfinance/yfinance_common";
import { globalCache } from "../src/integrations/common/cache";

async function testYFinanceStock() {
    console.log("🧪 測試 YFinance 股票數據\n");
    console.log("=".repeat(60));

    try {
        const symbol = "AAPL";
        const result = await yf.chart(symbol, {
            period1: "2024-01-01",
            period2: "2024-01-31",
        });

        console.log(`✅ 成功獲取 ${symbol} 數據`);
        console.log(`   數據點數: ${result.quotes.length}`);
    } catch (error: any) {
        console.error("❌ 測試失敗:", error.message);
    }

    console.log("\n" + "=".repeat(60));
}

// 執行測試並清理快取
testYFinanceStock().finally(() => {
    globalCache.dispose();
});
```

## 檢查清單

### 測試腳本撰寫檢查清單

-   [ ] 檔案命名符合 `test-[名稱].ts` 格式
-   [ ] 包含執行指令註釋
-   [ ] 使用 `-r tsconfig-paths/register`
-   [ ] 載入環境變數
-   [ ] 使用 Emoji 增強輸出可讀性
-   [ ] 使用分隔線 `"=".repeat(60)`
-   [ ] 包含錯誤處理和建議
-   [ ] 清理資料庫連接（如使用）
-   [ ] **清理 globalCache（如使用 integration）**
-   [ ] 使用 `process.exit(0/1)` 控制退出碼
-   [ ] 測試輸出清晰易讀

## 相關文檔

-   [文檔規範](../../.agent/standards/documentation.md)
-   [開發指南](../guides/getting-started.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-09 | 初始版本 | -    |
