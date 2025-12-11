---
description: 新增生產環境建置腳本和配置
---

# 新增生產建置腳本 (Add Production Build)

## 概述

本工作流程用於設置前後端整合的生產環境建置流程。

**設置內容**：

1. 配置前端 build 輸出到後端目錄
2. 配置後端提供靜態檔案服務
3. 新增 build scripts 到 package.json

---

## 📋 執行步驟

### 1. 配置前端 Build 輸出

修改 `client/vite.config.ts`，設置 build 輸出路徑：

```typescript
export default defineConfig({
    // ... 其他配置
    build: {
        outDir: "../server/dist/public",
        emptyOutDir: true,
    },
});
```

### 2. 配置後端靜態檔案服務

修改 `server/src/app.ts`，新增靜態檔案服務：

```typescript
import path from "path";

// Serve static files from public directory (production build of client)
const publicPath = path.join(__dirname, "../public");
app.use(express.static(publicPath));

// API Routes
app.use("/api", routes);

// SPA fallback - serve index.html for all non-API routes
app.get("*", (req, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
});
```

> [!IMPORTANT]
> SPA fallback 必須放在所有 API 路由之後，避免攔截 API 請求。

### 3. 新增 Build Scripts

在 `server/package.json` 中新增建置腳本：

```json
{
    "scripts": {
        "build": "tsc && tsc-alias",
        "build:client": "cd ../client && npm run build",
        "build:full": "npm run build:client && npm run build",
        "start": "node dist/server.js"
    }
}
```

### 4. 測試建置流程

```powershell
# 完整建置
cd server
npm run build:full

# 啟動生產環境伺服器
npm start
```

訪問 `http://localhost:3000` 驗證前端是否正常顯示。

---

## ✅ 檢查清單

完成後確認：

-   [ ] `client/vite.config.ts` 已配置 `outDir`
-   [ ] `server/src/app.ts` 已新增靜態檔案服務
-   [ ] `server/package.json` 已新增 build scripts
-   [ ] 測試建置流程成功
-   [ ] 生產環境伺服器可正常啟動

---

## 📝 注意事項

-   **建置順序**: `build:full` 會先建置前端，再建置後端
-   **路徑配置**: 確保 `outDir` 和 `publicPath` 路徑正確對應
-   **依賴安裝**: 確保兩個專案的依賴都已安裝（`npm install`）

---

## 📚 相關文檔

-   [設置前端專案](./setup-client.md)
-   [設置後端專案](./setup-server.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
