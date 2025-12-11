---
description: 為後端專案添加測試的標準流程
---

# 添加測試 Workflow

## 概述

此 workflow 用於為後端專案添加單元測試或整合測試，確保測試符合專案標準。

---

## 步驟

### 1. 確定測試類型

**整合測試** (Integration Tests):

-   測試 API 端點
-   測試多個模組的交互
-   需要資料庫連接
-   位置: `tests/integration/`

**單元測試** (Unit Tests):

-   測試單一函數或方法
-   不依賴外部資源
-   位置: `tests/unit/`

### 2. 創建測試檔案

#### 整合測試範例

**檔案**: `tests/integration/{功能名稱}.test.ts`

```typescript
import request from "supertest";
import app from "@/app";
import Model from "@/models/Model";
import { connectDB, clearDB, closeDB } from "../utils/testDb";

// 測試資料
const testData = {
    // 定義測試用資料
};

describe("{功能名稱} API Integration Tests", () => {
    beforeAll(async () => {
        await connectDB();
    });

    afterEach(async () => {
        await clearDB();
    });

    afterAll(async () => {
        await closeDB();
    });

    describe("POST /api/{endpoint}", () => {
        it("應該成功執行操作", async () => {
            // Arrange
            const data = new Model(testData);
            await data.save();

            // Act
            const response = await request(app).post("/api/{endpoint}").send({
                // 請求資料
            });

            // Assert
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });

        it("應該拒絕無效的請求", async () => {
            const response = await request(app).post("/api/{endpoint}").send({
                // 無效資料
            });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });
});
```

#### 單元測試範例

**檔案**: `tests/unit/{模組類型}/{檔案名稱}.test.ts`

```typescript
import { functionToTest } from "@/utils/module";

describe("{模組名稱}", () => {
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

### 3. 編寫測試案例

遵循 **AAA 模式**:

1. **Arrange**: 準備測試資料和環境
2. **Act**: 執行要測試的操作
3. **Assert**: 驗證結果

### 4. 測試覆蓋範圍

確保測試涵蓋：

-   ✅ 成功情境
-   ✅ 失敗情境
-   ✅ 邊界情況
-   ✅ 錯誤處理
-   ✅ 認證/授權（如適用）

### 5. 執行測試

```bash
# 執行所有測試
npm test

# 執行特定測試檔案
npm test -- {測試檔案名稱}

# 監視模式
npm run test:watch

# 查看覆蓋率
npm run test:coverage
```

### 6. 驗證測試

-   ✅ 所有測試通過
-   ✅ 測試覆蓋率達標
-   ✅ 測試命名清楚
-   ✅ 測試獨立且可重複

### 7. 提交變更

```bash
git add tests/
git commit -m "test: 添加 {功能名稱} 測試

- 添加整合測試 / 單元測試
- 測試覆蓋 {列出主要測試案例}
- 所有測試通過"
```

---

## 範例：添加訂單 API 整合測試

### 1. 創建測試檔案

**檔案**: `tests/integration/orders.test.ts`

### 2. 編寫測試

```typescript
import request from "supertest";
import app from "@/app";
import Store from "@/models/Store";
import Order from "@/models/Order";
import { connectDB, clearDB, closeDB } from "../utils/testDb";

const testStore = {
    storeName: "Test Store",
    storeCode: "TEST001",
    username: "testuser",
    password: "password123",
    // ... 其他必要欄位
};

const testOrder = {
    id: "order-001",
    orderNo: "001",
    items: [
        {
            id: 1,
            name: "Test Item",
            price: 100,
            qty: 2,
            // ...
        },
    ],
    total: 200,
    // ... 其他必要欄位
};

describe("Orders API Integration Tests", () => {
    let authToken: string;

    beforeAll(async () => {
        await connectDB();
    });

    beforeEach(async () => {
        await clearDB();

        // 創建測試店家並登入
        const store = new Store(testStore);
        await store.save();

        const loginResponse = await request(app).post("/api/auth/login").send({
            usernameOrEmail: testStore.username,
            password: testStore.password,
        });

        authToken = loginResponse.body.data.token;
    });

    afterAll(async () => {
        await closeDB();
    });

    describe("POST /api/orders", () => {
        it("應該成功創建訂單", async () => {
            const response = await request(app).post("/api/orders").set("Authorization", `Bearer ${authToken}`).send(testOrder);

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data.serverId).toBeDefined();
        });

        it("應該拒絕未認證的請求", async () => {
            const response = await request(app).post("/api/orders").send(testOrder);

            expect(response.status).toBe(401);
        });
    });

    describe("GET /api/orders", () => {
        it("應該返回訂單列表", async () => {
            // 先創建測試訂單
            await request(app).post("/api/orders").set("Authorization", `Bearer ${authToken}`).send(testOrder);

            const response = await request(app).get("/api/orders").set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeInstanceOf(Array);
            expect(response.body.data.length).toBeGreaterThan(0);
        });
    });
});
```

### 3. 執行測試

```bash
npm test -- orders.test.ts
```

### 4. 提交

```bash
git add tests/integration/orders.test.ts
git commit -m "test: 添加訂單 API 整合測試

- 測試訂單創建、查詢功能
- 測試認證和錯誤處理
- 所有測試通過"
```

---

## 最佳實踐

### 1. 測試命名

-   使用描述性名稱
-   使用「應該...」格式
-   清楚說明預期行為

### 2. 測試資料

-   使用有意義的測試資料
-   避免硬編碼
-   可重用的測試資料定義在檔案頂部

### 3. 測試隔離

-   每個測試獨立運行
-   使用 `beforeEach` 和 `afterEach` 清理環境
-   不要在測試間共享可變狀態

### 4. 斷言明確

-   使用具體的斷言
-   驗證關鍵欄位
-   提供清楚的錯誤訊息

### 5. 測試覆蓋

-   測試成功和失敗情境
-   測試邊界條件
-   測試錯誤處理

---

## 注意事項

-   **測試獨立性**: 確保測試不依賴執行順序
-   **資料清理**: 每個測試後清除資料
-   **超時設置**: MongoDB Memory Server 需要時間啟動
-   **認證測試**: 需要認證的 API 要先獲取 Token
-   **錯誤測試**: 不要忽略錯誤情況的測試

---

## 相關文檔

-   [測試規範](../standards/backend/testing.md)
-   [錯誤處理規範](../standards/backend/error-handling.md)
-   [API 開發規範](../standards/api/development.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
