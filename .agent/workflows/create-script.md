---
description: 建立測試或工具腳本的標準流程
---

# 建立腳本工作流程

## 概述

此 workflow 用於建立測試腳本或工具腳本，確保腳本可重用且有良好的文檔。

---

## 步驟

### 1. 確認腳本目的

明確腳本的用途:

-   測試腳本 (測試 API、功能)
-   資料庫腳本 (初始化、遷移、備份)
-   工具腳本 (資料處理、批次操作)
-   維護腳本 (清理、優化)

### 2. 選擇腳本位置

根據腳本類型選擇位置:

```
server/scripts/
├── test/          # 測試腳本
├── database/      # 資料庫腳本
├── maintenance/   # 維護腳本
└── tools/         # 工具腳本
```

### 3. 建立腳本檔案

使用 TypeScript 建立腳本:

```typescript
// server/scripts/test/test-api.ts

import axios from "axios";

/**
 * 測試 API 端點
 */
async function testAPI() {
    try {
        console.log("開始測試 API...");

        // 測試邏輯
        const response = await axios.get("http://localhost:3000/api/health");

        if (response.status === 200) {
            console.log("✅ API 測試成功");
        } else {
            console.error("❌ API 測試失敗");
        }
    } catch (error) {
        console.error("❌ 錯誤:", error);
        process.exit(1);
    }
}

// 執行測試
testAPI();
```

### 4. 新增 package.json 腳本 (可選)

如果腳本會經常使用，新增到 `package.json`:

```json
{
    "scripts": {
        "test:api": "ts-node server/scripts/test/test-api.ts",
        "db:seed": "ts-node server/scripts/database/seed-data.ts"
    }
}
```

### 5. 建立腳本文檔

在腳本目錄建立 `README.md`:

````markdown
# 測試腳本

## test-api.ts

測試 API 端點是否正常運作

**使用方式**:
\```bash
npm run test:api
\```

**前置需求**:

-   伺服器必須正在運行
-   資料庫必須已連接
````

### 6. 測試腳本

執行腳本確認運作正常:

```bash
npm run test:api
```

### 7. 檢查變更

**暫停讓使用者檢查**:

-   查看腳本程式碼
-   測試腳本執行
-   確認文檔完整

> [!CAUTION] > **禁止自動 Commit**: AI Agent **絕對不得**在未經使用者明確確認的情況下執行 `git commit`。

### 8. 準備提交 (需使用者確認)

**準備 commit message** (繁體中文):

```bash
chore: 新增 [腳本名稱] 腳本

- [腳本用途]
- [使用方式]
```

**詢問使用者**: "變更檢查完畢，是否要提交?"

---

## 腳本類型範例

### 測試腳本

```typescript
// server/scripts/test/test-database.ts

import mongoose from "mongoose";
import { User } from "../src/models/User";

async function testDatabase() {
    try {
        await mongoose.connect(process.env.MONGODB_URI!);
        console.log("✅ 資料庫連接成功");

        const count = await User.countDocuments();
        console.log(`📊 使用者數量: ${count}`);

        await mongoose.disconnect();
    } catch (error) {
        console.error("❌ 錯誤:", error);
        process.exit(1);
    }
}

testDatabase();
```

### 資料庫腳本

```typescript
// server/scripts/database/seed-data.ts

import mongoose from "mongoose";
import { User } from "../src/models/User";

async function seedData() {
    try {
        await mongoose.connect(process.env.MONGODB_URI!);

        // 清除現有資料
        await User.deleteMany({});

        // 新增測試資料
        await User.create([
            { username: "admin", email: "admin@example.com", role: "admin" },
            { username: "user1", email: "user1@example.com", role: "user" },
        ]);

        console.log("✅ 測試資料已建立");
        await mongoose.disconnect();
    } catch (error) {
        console.error("❌ 錯誤:", error);
        process.exit(1);
    }
}

seedData();
```

### 工具腳本

```typescript
// server/scripts/tools/export-data.ts

import mongoose from "mongoose";
import fs from "fs";
import { User } from "../src/models/User";

async function exportData() {
    try {
        await mongoose.connect(process.env.MONGODB_URI!);

        const users = await User.find().lean();
        fs.writeFileSync("users.json", JSON.stringify(users, null, 2));

        console.log(`✅ 已匯出 ${users.length} 筆使用者資料`);
        await mongoose.disconnect();
    } catch (error) {
        console.error("❌ 錯誤:", error);
        process.exit(1);
    }
}

exportData();
```

---

## 注意事項

-   腳本應有清楚的註釋
-   錯誤處理要完整
-   使用 `console.log` 提供執行回饋
-   敏感資訊使用環境變數
-   建立對應的文檔
-   **Commit message 使用繁體中文撰寫**

---

## 相關文檔

-   [文檔規範](../standards/core/documentation.md)
-   [Commit 規範](../standards/core/commit-guidelines.md)

## 版本歷史

| 版本 | 日期       | 說明               | 作者 |
| ---- | ---------- | ------------------ | ---- |
| 1.0  | 2025-12-10 | 初始版本（通用化） | -    |
