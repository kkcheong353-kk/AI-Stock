# TypeScript 類型擴展標準

## 概述

本文檔定義了在 TypeScript 專案中擴展第三方函式庫類型（如 Express Request）的標準做法。

---

## 核心原則

1. **集中管理**：所有類型擴展統一放在 `src/types/` 目錄
2. **明確宣告**：使用 `.d.ts` 檔案進行全域類型擴展
3. **正確配置**：確保 TypeScript 編譯器和 ts-node 能正確載入類型定義

---

## 目錄結構

```
src/
├── types/
│   ├── express.d.ts          # Express 類型擴展
│   ├── [library-name].d.ts   # 其他函式庫的類型擴展
│   └── *.types.ts             # 自定義類型定義
```

---

## Express Request 擴展範例

### 1. 創建類型擴展檔案

**檔案：`src/types/express.d.ts`**

```typescript
// Express Request 擴展
// 擴展 Express Request 介面以包含自訂屬性

import { IStore } from "./store.types";
import { JWTVerifyResult } from "@/utils/jwt";

declare global {
    namespace Express {
        interface Request {
            store?: IStore;
            user?: JWTVerifyResult;
        }
    }
}

export {};
```

**重要說明：**

-   ✅ 使用 `declare global` 進行全域擴展
-   ✅ 使用相對路徑導入同目錄下的類型（`"./store.types"`）
-   ✅ 可以使用路徑別名導入其他目錄的類型（`"@/utils/jwt"`）
-   ✅ 必須包含 `export {}` 使其成為模組

### 2. 配置 tsconfig.json

**必須配置：**

```json
{
    "compilerOptions": {
        "baseUrl": ".",
        "paths": {
            "@/*": ["src/*"]
        }
    },
    "include": ["src/**/*"],
    "exclude": ["node_modules", "dist"],
    "files": ["src/types/express.d.ts"]
}
```

**關鍵配置說明：**

| 配置項              | 說明                    | 必要性      |
| ------------------- | ----------------------- | ----------- |
| `files`             | 明確包含類型定義檔案    | ✅ **必須** |
| `baseUrl` + `paths` | 支援路徑別名（如 `@/`） | 建議        |
| `include`           | 包含所有原始碼          | 建議        |

> [!IMPORTANT] > **`files` 配置是關鍵！** 沒有這個配置，ts-node 無法在運行時載入自定義類型擴展。

### 3. 在中介軟體中使用

**檔案：`src/middleware/auth.ts`**

```typescript
import { Request, Response, NextFunction } from "express";
import Store from "@/models/Store";

export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // ... 認證邏輯

    // 將店家資訊附加到請求物件
    req.store = store; // ✅ TypeScript 現在知道 req.store 存在
    req.user = decoded;

    next();
};
```

### 4. 在 Controller 中使用

**檔案：`src/controllers/authController.ts`**

```typescript
import { Request, Response, NextFunction } from "express";

export const verify = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // ✅ TypeScript 知道 req.store 的類型
    const store = req.store!;

    res.json({
        success: true,
        data: {
            storeCode: store.storeCode,
            storeName: store.storeName,
        },
    });
};
```

---

## 常見問題

### Q1: 為什麼需要 `files` 配置？

**A:** TypeScript 編譯器預設只載入 `node_modules/@types` 中的類型定義。對於專案中的自定義類型擴展，必須使用 `files` 明確告訴編譯器要包含這些檔案。

### Q2: 可以使用 `typeRoots` 代替 `files` 嗎？

**A:** 不建議。`typeRoots` 主要用於指定類型定義的搜尋目錄，但 `ts-node` 可能無法正確處理。使用 `files` 是最簡單且最可靠的方法。

### Q3: 導入路徑應該使用相對路徑還是絕對路徑？

**A:**

-   ✅ **同目錄**：使用相對路徑（`"./store.types"`）
-   ✅ **其他目錄**：可使用路徑別名（`"@/utils/jwt"`）
-   ❌ **避免**：跨目錄的複雜相對路徑（`"../../utils/jwt"`）

### Q4: 如果有多個類型擴展檔案怎麼辦？

**A:** 在 `files` 陣列中列出所有類型擴展檔案：

```json
{
    "files": ["src/types/express.d.ts", "src/types/socket-io.d.ts", "src/types/passport.d.ts"]
}
```

---

## 檢查清單

建立新的類型擴展時，請確認：

-   [ ] 類型擴展檔案放在 `src/types/` 目錄
-   [ ] 檔案使用 `.d.ts` 副檔名
-   [ ] 使用 `declare global` 進行全域擴展
-   [ ] 檔案末尾包含 `export {}`
-   [ ] `tsconfig.json` 的 `files` 陣列包含該檔案
-   [ ] 執行 `npm run dev` 確認無 TypeScript 錯誤

---

## 參考資源

-   [TypeScript Declaration Merging](https://www.typescriptlang.org/docs/handbook/declaration-merging.html)
-   [TypeScript Module Augmentation](https://www.typescriptlang.org/docs/handbook/declaration-files/templates/module-d-ts.html)
-   [Express TypeScript Guide](https://expressjs.com/en/advanced/best-practice-performance.html)
