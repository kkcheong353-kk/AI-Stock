---
description: 設置後端專案（Node.js + TypeScript + Express + MongoDB）
---

# 設置後端專案 (Setup Server Project)

## 概述

本工作流程用於創建完整的 Node.js 後端專案，包含所有必要的依賴、配置和實用腳本。

**技術棧**：

-   Node.js + TypeScript
-   Express
-   MongoDB + Mongoose
-   錯誤處理中介軟體
-   DB Backup/Restore Scripts

---

## 📋 執行步驟

### 0. 確定專案名稱

**詢問使用者**：「請提供專案名稱（例如：my-server、pos-backend）」

> [!IMPORTANT]
> 此名稱將用於 `package.json` 的 `name` 欄位。
> 建議使用 kebab-case 格式。

### 1. 初始化專案

```powershell
# 創建專案目錄
New-Item -ItemType Directory -Path "server" -Force
cd server

# 初始化 npm（會詢問專案資訊）
npm init
# 或使用專案名稱直接初始化
# npm init -y
# 然後手動修改 package.json 的 name 欄位
```

### 2. 安裝核心依賴

```powershell
# 核心依賴
npm install express mongoose dotenv cors

# TypeScript 相關
npm install -D typescript @types/node @types/express @types/cors
npm install -D ts-node nodemon tsconfig-paths

# 開發工具
npm install -D @types/jest jest ts-jest
```

### 3. 配置 TypeScript

創建 `tsconfig.json`：

```json
{
    "compilerOptions": {
        "target": "ES2020",
        "module": "commonjs",
        "lib": ["ES2020"],
        "outDir": "./dist",
        "rootDir": "./src",
        "strict": true,
        "esModuleInterop": true,
        "skipLibCheck": true,
        "forceConsistentCasingInFileNames": true,
        "resolveJsonModule": true,
        "moduleResolution": "node",
        "baseUrl": ".",
        "paths": {
            "@/*": ["src/*"]
        }
    },
    "include": ["src/**/*"],
    "exclude": ["node_modules", "dist"]
}
```

### 4. 創建目錄結構

```powershell
# 創建標準目錄結構
New-Item -ItemType Directory -Path "src\models" -Force
New-Item -ItemType Directory -Path "src\controllers" -Force
New-Item -ItemType Directory -Path "src\services" -Force
New-Item -ItemType Directory -Path "src\routes" -Force
New-Item -ItemType Directory -Path "src\middleware" -Force
New-Item -ItemType Directory -Path "src\utils" -Force
New-Item -ItemType Directory -Path "src\config" -Force
New-Item -ItemType Directory -Path "src\types" -Force
New-Item -ItemType Directory -Path "scripts\db" -Force
New-Item -ItemType Directory -Path "scripts\test" -Force
New-Item -ItemType Directory -Path "backups" -Force
```

### 5. 創建錯誤處理工具

創建 `src/utils/errors.ts`：

```typescript
// 自訂錯誤類別
export class AppError extends Error {
    public statusCode: number;
    public errorCode: string;
    public isOperational: boolean;
    public originalError?: any;

    constructor(message: string, statusCode: number, errorCode?: string, originalError?: any) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode || "INTERNAL_SERVER_ERROR";
        this.isOperational = true;
        this.originalError = originalError;
        Error.captureStackTrace(this, this.constructor);
    }
}

export class BadRequestError extends AppError {
    constructor(message: string = "Bad Request", errorCode: string = "BAD_REQUEST", originalError?: any) {
        super(message, 400, errorCode, originalError);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = "Unauthorized", errorCode: string = "UNAUTHORIZED", originalError?: any) {
        super(message, 401, errorCode, originalError);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found", errorCode: string = "NOT_FOUND", originalError?: any) {
        super(message, 404, errorCode, originalError);
    }
}

export class InternalServerError extends AppError {
    constructor(message: string = "Internal Server Error", errorCode: string = "INTERNAL_SERVER_ERROR", originalError?: any) {
        super(message, 500, errorCode, originalError);
    }
}
```

### 6. 創建錯誤處理中介軟體

創建 `src/middleware/errorHandler.ts`：

```typescript
import { Request, Response, NextFunction } from "express";
import { AppError } from "@/utils/errors";

export const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
    // 已知的操作錯誤
    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            success: false,
            errorCode: error.errorCode,
            error: error.message,
            details: process.env.NODE_ENV === "development" && error.originalError ? error.originalError : undefined,
        });
    }

    // Mongoose 驗證錯誤
    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            error: "Validation failed",
            details: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }

    // Mongoose Cast 錯誤
    if (error.name === "CastError") {
        return res.status(400).json({
            success: false,
            error: "Invalid ID format",
        });
    }

    // MongoDB 重複鍵錯誤
    if ((error as any).code === 11000) {
        return res.status(409).json({
            success: false,
            error: "Duplicate entry",
        });
    }

    // 未預期的錯誤
    console.error("❌ Unexpected Error:", error);
    return res.status(500).json({
        success: false,
        error: "Internal server error",
        details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
};

// 404 處理
export const notFoundHandler = (req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        error: `Route ${req.method} ${req.path} not found`,
    });
};
```

### 7. 創建資料庫連接

創建 `src/config/database.ts`：

```typescript
import mongoose from "mongoose";

export async function connectDatabase() {
    try {
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/mydb";
        await mongoose.connect(mongoUri);
        console.log("✅ MongoDB 連接成功");
    } catch (error) {
        console.error("❌ MongoDB 連接失敗:", error);
        process.exit(1);
    }
}
```

### 8. 創建主應用程式

創建 `src/app.ts`：

```typescript
import express from "express";
import cors from "cors";
import { errorHandler, notFoundHandler } from "@/middleware/errorHandler";

const app = express();

// 中介軟體
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由
// app.use("/api", apiRoutes);

// 404 處理（必須在所有路由之後）
app.use(notFoundHandler);

// 錯誤處理（必須在最後）
app.use(errorHandler);

export default app;
```

創建 `src/index.ts`：

```typescript
import dotenv from "dotenv";
import path from "path";
import app from "./app";
import { connectDatabase } from "@/config/database";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // 連接資料庫
        await connectDatabase();

        // 啟動伺服器
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("❌ Failed to start server:", error);
        process.exit(1);
    }
}

startServer();
```

### 9. 創建 DB Backup Script

創建 `scripts/db/backup.ts`：

```typescript
// 備份 MongoDB 資料庫
// npx ts-node -r tsconfig-paths/register scripts/db/backup.ts

import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const execAsync = promisify(exec);

async function backupDatabase() {
    console.log("🧪 開始備份資料庫\n");
    console.log("=".repeat(60));

    try {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, -5);

        const backupDir = path.join(__dirname, "../../backups", String(year), month);
        const backupFile = path.join(backupDir, `${timestamp}.gz`);

        // 創建目錄
        fs.mkdirSync(backupDir, { recursive: true });

        // 執行 mongodump
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/mydb";
        await execAsync(`mongodump --uri="${mongoUri}" --archive="${backupFile}" --gzip`);

        console.log(`✅ 備份完成: ${backupFile}`);
        console.log("=".repeat(60));
    } catch (error: any) {
        console.error("\n❌ 備份失敗:", error.message);
        process.exit(1);
    }
}

backupDatabase();
```

### 10. 創建 DB Restore Script

創建 `scripts/db/restore.ts`：

```typescript
// 還原 MongoDB 資料庫
// npx ts-node -r tsconfig-paths/register scripts/db/restore.ts [backup-file]

import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const execAsync = promisify(exec);

async function restoreDatabase() {
    console.log("🧪 開始還原資料庫\n");
    console.log("=".repeat(60));

    try {
        // 取得備份檔案路徑
        const backupFile = process.argv[2];

        if (!backupFile) {
            console.error("❌ 請提供備份檔案路徑");
            console.log("\n使用方式:");
            console.log("  npx ts-node -r tsconfig-paths/register scripts/db/restore.ts <backup-file>");
            process.exit(1);
        }

        if (!fs.existsSync(backupFile)) {
            console.error(`❌ 備份檔案不存在: ${backupFile}`);
            process.exit(1);
        }

        // 執行 mongorestore
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/mydb";
        await execAsync(`mongorestore --uri="${mongoUri}" --archive="${backupFile}" --gzip --drop`);

        console.log(`✅ 還原完成: ${backupFile}`);
        console.log("=".repeat(60));
    } catch (error: any) {
        console.error("\n❌ 還原失敗:", error.message);
        process.exit(1);
    }
}

restoreDatabase();
```

### 11. 創建環境變數模板

創建 `.env.example`：

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/mydb

# JWT (如需要)
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
```

創建 `.env`：

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/mydb
```

### 12. 更新 package.json

```json
{
    "scripts": {
        "dev": "nodemon --exec ts-node -r tsconfig-paths/register src/index.ts",
        "build": "tsc",
        "start": "node dist/index.js",
        "db:backup": "ts-node -r tsconfig-paths/register scripts/db/backup.ts",
        "db:restore": "ts-node -r tsconfig-paths/register scripts/db/restore.ts"
    }
}
```

創建 `nodemon.json`：

```json
{
    "watch": ["src"],
    "ext": "ts,json",
    "ignore": ["src/**/*.spec.ts"],
    "exec": "ts-node -r tsconfig-paths/register src/index.ts"
}
```

---

## ✅ 檢查清單

完成後確認：

-   [ ] npm 專案已初始化
-   [ ] 所有依賴已安裝
-   [ ] TypeScript 配置已完成
-   [ ] 目錄結構已建立
-   [ ] 錯誤處理工具已創建
-   [ ] 錯誤處理中介軟體已創建
-   [ ] 資料庫連接已設置
-   [ ] 主應用程式已創建
-   [ ] DB backup/restore scripts 已創建
-   [ ] 環境變數模板已創建
-   [ ] package.json scripts 已更新

---

## 🧪 測試

```powershell
# 啟動開發伺服器
npm run dev

# 建置
npm run build

# 備份資料庫
npm run db:backup

# 還原資料庫
npm run db:restore backups/2025/12/2025-12-11T00-00-00.gz
```

---

## 📚 相關文檔

-   [錯誤處理規範](../standards/backend/error-handling.md)
-   [資料庫設計規範](../standards/backend/database-schema.md)
-   [測試腳本規範](../standards/backend/test-scripts.md)
-   [API 開發規範](../standards/api/development.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
