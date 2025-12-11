# 後端測試規範

## 概述

本文件定義 Node.js + TypeScript 後端專案的測試標準，包含單元測試、整合測試的撰寫規範和環境設置。

---

## 測試框架與工具

### 核心工具

-   **測試框架**: Jest
-   **TypeScript 支援**: ts-jest
-   **HTTP 測試**: supertest
-   **測試資料庫**: mongodb-memory-server

### 安裝依賴

```bash
npm install --save-dev jest ts-jest @types/jest
npm install --save-dev supertest @types/supertest
npm install --save-dev mongodb-memory-server
```

---

## 專案結構

```
server/
├── src/                    # 原始碼
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   └── ...
├── tests/                  # 測試檔案
│   ├── unit/              # 單元測試
│   │   ├── models/
│   │   ├── services/
│   │   └── utils/
│   ├── integration/       # 整合測試
│   │   ├── auth.test.ts
│   │   └── orders.test.ts
│   └── utils/             # 測試工具
│       └── testDb.ts      # 測試資料庫工具
├── jest.config.js         # Jest 配置
└── tsconfig.json          # TypeScript 配置
```

---

## Jest 配置

### jest.config.js

```javascript
/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
    preset: "ts-jest",
    testEnvironment: "node",
    roots: ["<rootDir>/src", "<rootDir>/tests"],
    testMatch: ["**/__tests__/**/*.ts", "**/?(*.)+(spec|test).ts"],
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/src/$1",
    },
    collectCoverageFrom: [
        "src/**/*.ts",
        "!src/**/*.d.ts",
        "!src/index.ts", // 排除入口文件
    ],
    coverageDirectory: "coverage",
    coverageReporters: ["text", "lcov", "html"],
    testTimeout: 30000, // 30 秒超時（MongoDB Memory Server 需要時間啟動）
    verbose: true,
};
```

### tsconfig.json 配置

確保 `tests` 目錄包含在編譯範圍內：

```json
{
    "compilerOptions": {
        // ... 其他配置
        "baseUrl": ".",
        "paths": {
            "@/*": ["src/*"]
        }
    },
    "include": ["src/**/*", "tests/**/*"]
}
```

---

## 測試資料庫設置

### 測試資料庫工具 (tests/utils/testDb.ts)

```typescript
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongoServer: MongoMemoryServer;

/**
 * 在所有測試開始前連接到 MongoDB Memory Server
 */
export const connectDB = async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
};

/**
 * 清除所有資料庫集合
 */
export const clearDB = async () => {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        await collections[key].deleteMany({});
    }
};

/**
 * 關閉資料庫連接並停止 MongoDB Memory Server
 */
export const closeDB = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    await mongoServer.stop();
};
```

### 使用方式

```typescript
import { connectDB, clearDB, closeDB } from "../utils/testDb";

describe("Test Suite", () => {
    // 在所有測試開始前連接資料庫
    beforeAll(async () => {
        await connectDB();
    });

    // 每個測試後清除資料
    afterEach(async () => {
        await clearDB();
    });

    // 所有測試結束後關閉資料庫
    afterAll(async () => {
        await closeDB();
    });

    // 測試案例...
});
```

---

## 整合測試規範

### 檔案命名

-   **位置**: `tests/integration/`
-   **命名**: `{功能名稱}.test.ts`
-   **範例**: `auth.test.ts`, `orders.test.ts`

### 測試結構

```typescript
import request from "supertest";
import app from "@/app";
import Model from "@/models/Model";
import { connectDB, clearDB, closeDB } from "../utils/testDb";

// 測試資料
const testData = {
    // 定義測試用資料
};

describe("Feature API Integration Tests", () => {
    beforeAll(async () => {
        await connectDB();
    });

    afterEach(async () => {
        await clearDB();
    });

    afterAll(async () => {
        await closeDB();
    });

    describe("POST /api/endpoint", () => {
        it("應該成功執行操作", async () => {
            // Arrange: 準備測試資料
            const data = new Model(testData);
            await data.save();

            // Act: 執行 API 請求
            const response = await request(app).post("/api/endpoint").send({
                // 請求資料
            });

            // Assert: 驗證結果
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeDefined();
        });

        it("應該拒絕無效的請求", async () => {
            const response = await request(app).post("/api/endpoint").send({
                // 無效資料
            });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.code).toBe("ERROR_CODE");
        });
    });
});
```

### 測試案例組織

使用 **AAA 模式** (Arrange-Act-Assert)：

1. **Arrange**: 準備測試資料和環境
2. **Act**: 執行要測試的操作
3. **Assert**: 驗證結果

### 測試覆蓋範圍

每個 API 端點應測試：

-   ✅ **成功情境**: 正常操作應返回正確結果
-   ✅ **失敗情境**: 無效輸入應返回適當錯誤
-   ✅ **邊界情況**: 空值、極端值、特殊字元
-   ✅ **認證/授權**: 需要認證的端點應測試 Token 驗證
-   ✅ **資料驗證**: 測試資料格式和必填欄位

---

## 單元測試規範

### 檔案命名

-   **位置**: `tests/unit/{模組類型}/`
-   **命名**: `{檔案名稱}.test.ts`
-   **範例**: `tests/unit/utils/jwt.test.ts`

### 測試結構

```typescript
import { functionToTest } from "@/utils/module";

describe("Module Name", () => {
    describe("functionToTest", () => {
        it("應該在正常情況下返回預期結果", () => {
            const result = functionToTest(validInput);
            expect(result).toBe(expectedOutput);
        });

        it("應該處理錯誤情況", () => {
            expect(() => functionToTest(invalidInput)).toThrow();
        });
    });
});
```

---

## 測試資料管理

### 測試資料原則

1. **獨立性**: 每個測試應該獨立，不依賴其他測試
2. **可重複性**: 測試結果應該一致且可重複
3. **清理**: 每個測試後清除資料，避免污染

### 測試資料範例

```typescript
// 定義可重用的測試資料
const testStore = {
    storeName: "Test Store",
    storeCode: "TEST001",
    username: "testuser",
    email: "test@example.com",
    password: "password123",
    contactInfo: {
        phone: "1234567890",
        address: "Test Address",
        manager: "Test Manager",
    },
    businessSettings: {
        timezone: "Asia/Taipei",
        businessDayStartHour: 6,
        businessDayStartMinute: 0,
        currency: "TWD",
    },
};
```

---

## 執行測試

### package.json 腳本

```json
{
    "scripts": {
        "test": "jest",
        "test:watch": "jest --watch",
        "test:coverage": "jest --coverage",
        "test:integration": "jest tests/integration",
        "test:unit": "jest tests/unit"
    }
}
```

### 執行指令

```bash
# 執行所有測試
npm test

# 監視模式（開發時使用）
npm run test:watch

# 查看測試覆蓋率
npm run test:coverage

# 只執行整合測試
npm run test:integration

# 只執行單元測試
npm run test:unit
```

---

## 最佳實踐

### 1. 測試命名

-   使用描述性的測試名稱
-   使用「應該...」格式
-   清楚說明測試的預期行為

```typescript
// ✅ 好的命名
it("應該在提供有效憑證時成功登入", async () => {});
it("應該在密碼錯誤時返回 401 錯誤", async () => {});

// ❌ 不好的命名
it("測試登入", async () => {});
it("test1", async () => {});
```

### 2. 測試隔離

-   每個測試應該獨立運行
-   使用 `beforeEach` 和 `afterEach` 確保測試環境乾淨

```typescript
describe("Test Suite", () => {
    beforeEach(async () => {
        // 每個測試前的設置
        await clearDB();
    });

    afterEach(async () => {
        // 每個測試後的清理
        await clearDB();
    });
});
```

### 3. 斷言明確性

-   使用具體的斷言
-   驗證關鍵欄位而非整個物件

```typescript
// ✅ 好的斷言
expect(response.status).toBe(200);
expect(response.body.success).toBe(true);
expect(response.body.data.token).toBeDefined();
expect(response.body.data.store.storeCode).toBe("TEST001");

// ❌ 不夠明確
expect(response).toBeDefined();
expect(response.body).toBeTruthy();
```

### 4. 錯誤測試

-   測試錯誤情況和邊界條件
-   驗證錯誤訊息和錯誤碼

```typescript
it("應該拒絕缺少必填欄位的請求", async () => {
    const response = await request(app).post("/api/endpoint").send({
        // 缺少必填欄位
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe("MISSING_REQUIRED_FIELDS");
    expect(response.body.error).toContain("required");
});
```

### 5. 測試覆蓋率目標

-   **Controllers**: 80%+
-   **Services**: 90%+
-   **Utils**: 95%+
-   **Models**: 70%+ (Mongoose 方法)

---

## 常見問題

### Q: MongoDB Memory Server 啟動很慢？

A: 這是正常的，第一次啟動需要下載 MongoDB 二進制檔案。可以：

-   增加 `testTimeout` 到 30000ms
-   使用 `beforeAll` 而非 `beforeEach` 來減少啟動次數

### Q: 測試之間互相影響？

A: 確保：

-   每個測試後使用 `clearDB()` 清除資料
-   不要在測試間共享可變狀態
-   使用獨立的測試資料

### Q: 如何測試需要認證的 API？

A: 先執行登入獲取 Token，然後在後續請求中使用：

```typescript
it("應該驗證有效的 Token", async () => {
    // 1. 登入獲取 Token
    const loginResponse = await request(app).post("/api/auth/login").send({
        usernameOrEmail: "testuser",
        password: "password123",
    });

    const token = loginResponse.body.data.token;

    // 2. 使用 Token 訪問受保護的端點
    const response = await request(app).get("/api/protected").set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
});
```

---

## 相關文檔

-   [錯誤處理規範](./error-handling.md)
-   [API 開發規範](../api/development.md)
-   [資料庫 Schema 設計](./database-schema.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
