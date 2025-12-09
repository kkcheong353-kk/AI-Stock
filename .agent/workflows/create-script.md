---
description: 建立測試或工具腳本的標準流程
---

# 建立腳本工作流程

## 概述

此 workflow 用於建立測試腳本、資料遷移腳本或一次性任務腳本，確保腳本符合專案標準且安全執行。

---

## 步驟

### 1. 定義腳本目標

在 `task.md` 中記錄（如果任務較小可跳過）：

-   **目標**: 測試特定功能 / 資料遷移 / 偵錯
-   **類型**:
    -   `test-`: 測試腳本 (如 `test-provider.ts`)
    -   `migration-`: 資料遷移 (如 `migration-add-column.ts`)
    -   `tool-`: 工具腳本 (如 `tool-reset-db.ts`)
-   **依賴**: 是否需要資料庫？是否需要 integration？

### 2. 建立腳本檔案

根據 [.agent/standards/test-scripts.md](../standards/test-scripts.md) 建立檔案。

**位置**: `server/scripts/` (通常)

**命名**: `test-[功能名稱].ts` 或 `[類型]-[名稱].ts`

**模板**:

```typescript
// [描述]
// npx ts-node -r tsconfig-paths/register scripts/[檔名].ts

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function run() {
    console.log("🚀 開始執行 [腳本名稱]\n");
    console.log("=".repeat(60));

    try {
        // 連接資料庫 (如果需要)
        if (process.env.MONGODB_URI) {
            await mongoose.connect(process.env.MONGODB_URI);
            console.log("✅ 資料庫連接成功\n");
        }

        // --- 腳本邏輯 ---
        // result = await ...

        console.log("   ✅ 執行成功");
    } catch (error: any) {
        console.error("\n❌ 執行失敗:", error.message);
    } finally {
        // 清理資源
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
            console.log("\n🔌 資料庫連接已關閉");
        }
    }
}

run()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
```

### 3. 實作邏輯

-   遵循 `test-scripts.md` 的規範
-   使用 Emoji 增強輸出可讀性
-   確保資源正確清理 (`finally` 區塊)
-   如果是 Integration 測試，務必清理 `globalCache`

### 4. 執行與測試

使用 `npx` 執行腳本：

```bash
# 在 server 目錄下
cd server
npx ts-node -r tsconfig-paths/register scripts/[檔名].ts
```

-   [ ] 確認執行成功
-   [ ] 確認資源已清理
-   [ ] 確認沒有副作用（或副作用符合預期）

### 5. 清理或保存

**如果是暫時性腳本**:

-   執行完畢後刪除檔案
-   不需要提交

**如果是永久性腳本**:

-   確保腳本沒有硬編碼的敏感資訊（使用 `.env`）
-   確保註釋完整

### 6. 準備提交 (需使用者確認)

> [!CAUTION] > **禁止自動 Commit**: AI Agent **絕對不得**在未經使用者明確確認的情況下執行 `git commit`。
> 必須先詢問使用者並等待確認後才能執行。

**準備 commit message** (繁體中文):

```bash
chore: 新增 [腳本名稱] 腳本

- 用於 [用途描述]
```

或

```bash
test: 新增 [功能名稱] 測試腳本

- 測試 [測試項目]
```

**詢問使用者**: "腳本建立/測試完畢，是否要提交?"

-   ✅ 如果使用者確認，執行 `git add` 和 `git commit`
-   ❌ 如果使用者拒絕，說明原因並調整

---

## 相關文檔

-   [測試腳本規範](../standards/test-scripts.md)
-   [一人開發規範](../standards/solo-dev.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-09 | 初始版本 | -    |
