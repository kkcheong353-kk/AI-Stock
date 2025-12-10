# 測試腳本撰寫規範

## 概述

本文檔定義了專案中測試腳本的撰寫標準，確保測試腳本的一致性、可維護性和可靠性。

適用於 Node.js + TypeScript 專案。

## 基本結構

### 檔案命名

```
test-[功能名稱].ts
```

範例：

-   `test-api.ts` - 測試 API 端點
-   `test-database.ts` - 測試資料庫連接
-   `test-service.ts` - 測試服務層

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

async function testFeature() {
    console.log("🧪 測試 [功能描述]\\n");
    console.log("=".repeat(60));

    try {
        // 連接資料庫（如需要）
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/mydb";
        await mongoose.connect(mongoUri);
        console.log("✅ 資料庫連接成功\\n");

        // 測試邏輯
        console.log("📝 測試 1: [測試項目]");
        const start = Date.now();

        // 執行測試
        const result = await someFunction();

        const duration = Date.now() - start;
        console.log(`   結果: ${result}`);
        console.log(`   耗時: ${duration}ms`);
        console.log("   ✅ 測試 1 通過\\n");

        // 總結
        console.log("=".repeat(60));
        console.log("🎉 所有測試通過！");
        console.log("=".repeat(60));
    } catch (error: any) {
        console.error("\\n❌ 測試失敗:", error.message);

        // 提供具體的錯誤建議
        if (error.message.includes("connection")) {
            console.log("\\n💡 建議:");
            console.log("   1. 檢查資料庫是否運行");
            console.log("   2. 確認連接字串正確");
        }
    } finally {
        // 清理資源
        await mongoose.connection.close();
        console.log("\\n🔌 資料庫連接已關閉");
    }
}

// 執行測試
testFeature()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
```

## 重要規範

### 1. 資源清理

```typescript
try {
    await mongoose.connect(mongoUri);
    // ... 測試邏輯
} finally {
    await mongoose.connection.close();
    console.log("\\n🔌 資料庫連接已關閉");
}
```

### 2. 輸出格式

使用 Emoji 增強可讀性：

-   🧪 測試開始
-   ✅ 成功
-   ❌ 失敗
-   📝 測試項目
-   💡 建議
-   🎉 完成
-   🔌 連接/斷開

### 3. 錯誤處理

提供具體建議：

```typescript
catch (error: any) {
    console.error("\\n❌ 測試失敗:", error.message);

    // 根據錯誤類型提供建議
    if (error.code === "ECONNREFUSED") {
        console.log("\\n💡 無法連接到服務:");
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
const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/mydb";
const apiKey = process.env.API_KEY;
```

## 檢查清單

-   [ ] 檔案命名符合 `test-[名稱].ts` 格式
-   [ ] 包含執行指令註釋
-   [ ] 使用 `-r tsconfig-paths/register`
-   [ ] 載入環境變數
-   [ ] 使用 Emoji 增強輸出可讀性
-   [ ] 使用分隔線 `"=".repeat(60)`
-   [ ] 包含錯誤處理和建議
-   [ ] 清理資料庫連接（如使用）
-   [ ] 使用 `process.exit(0/1)` 控制退出碼
-   [ ] 測試輸出清晰易讀

## 相關文檔

-   [文檔規範](../core/documentation.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-10 | 初始版本 | -    |
