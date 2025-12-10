# 後端架構概覽

## 概述

Trading Agent 後端採用 Node.js + TypeScript + Express 架構,提供 RESTful API 和 SSE (Server-Sent Events) 實時更新功能。系統整合多個外部資料供應商,使用 MongoDB 儲存資料,並透過 LangChain 整合大型語言模型進行股票分析。

## 技術棧

### 核心框架

-   **Node.js**: v18+ 運行環境
-   **TypeScript**: 類型安全的 JavaScript
-   **Express**: Web 框架

### 資料庫

-   **MongoDB**: NoSQL 資料庫
-   **Mongoose**: MongoDB ODM

### 認證與安全

-   **JWT**: JSON Web Token 認證
-   **bcryptjs**: 密碼雜湊
-   **crypto**: Token 生成

### LLM 整合

-   **LangChain**: LLM 框架
-   **OpenAI**: GPT-4o, GPT-4o-mini
-   **Anthropic**: Claude (可選)

### 外部 API

-   **Alpha Vantage**: 股票資料、技術指標
-   **yfinance**: 股票歷史資料
-   **AAStocks**: 港股基本面資料
-   **Google News**: 新聞資料

### 其他工具

-   **Nodemailer**: Email 服務
-   **Axios**: HTTP 客戶端
-   **Puppeteer**: 網頁爬蟲 (用於 AAStocks)

## 目錄結構

```
server/
├── src/
│   ├── config/                     # 配置模組
│   │   ├── database.ts            # MongoDB 連線
│   │   ├── env.ts                 # 環境變數
│   │   ├── llmConfigs.ts          # LLM 配置
│   │   ├── marketConfigs.ts       # 市場配置
│   │   └── index.ts
│   │
│   ├── controllers/               # 控制器
│   │   ├── authController.ts      # 認證控制器
│   │   ├── analysisController.ts  # 分析控制器
│   │   └── index.ts
│   │
│   ├── middlewares/               # 中介層
│   │   ├── authMiddleware.ts      # 認證中介層
│   │   ├── authValidation.ts      # 認證驗證
│   │   ├── errorHandler.ts        # 錯誤處理
│   │   └── validation.ts          # 通用驗證
│   │
│   ├── models/                    # 資料模型
│   │   ├── User.ts                # 使用者模型
│   │   ├── AnalysisRequest.ts     # 分析請求模型
│   │   ├── AnalysisReport.ts      # 分析報告模型
│   │   ├── AppConfig.ts           # 應用配置模型
│   │   ├── UserConfig.ts          # 使用者配置模型
│   │   └── index.ts
│   │
│   ├── routes/                    # 路由
│   │   ├── auth.ts                # 認證路由
│   │   ├── analysis.ts            # 分析路由
│   │   ├── stockSearch.ts         # 股票搜尋路由
│   │   ├── appConfig.ts           # 應用配置路由
│   │   ├── userConfig.ts          # 使用者配置路由
│   │   └── index.ts
│   │
│   ├── services/                  # 服務層
│   │   ├── analysis/              # 分析服務
│   │   │   ├── market.ts          # 市場分析
│   │   │   ├── news.ts            # 新聞分析
│   │   │   ├── fundamentals.ts    # 基本面分析
│   │   │   ├── debate.ts          # 多空辯論
│   │   │   ├── trader.ts          # 交易員決策
│   │   │   ├── risk.ts            # 風險分析
│   │   │   └── index.ts
│   │   │
│   │   ├── workflow/              # 工作流程
│   │   │   ├── generators.ts      # 工作流程生成
│   │   │   ├── executors.ts       # 工作流程執行
│   │   │   ├── managers.ts        # 狀態管理
│   │   │   ├── helpers.ts         # 輔助函式
│   │   │   └── index.ts
│   │   │
│   │   ├── config/                # 配置服務
│   │   │   └── ApiKeyManager.ts   # API Key 管理
│   │   │
│   │   └── emailService.ts        # Email 服務
│   │
│   ├── integrations/              # 外部整合
│   │   ├── alpha_vantage/         # Alpha Vantage
│   │   ├── yfinance/              # yfinance
│   │   ├── aastocks/              # AAStocks
│   │   ├── google/                # Google News
│   │   └── common/                # 共用工具
│   │
│   ├── utils/                     # 工具函式
│   │   ├── jwtUtils.ts            # JWT 工具
│   │   ├── errors.ts              # 錯誤類別
│   │   ├── helpers.ts             # 輔助函式
│   │   └── TokenTracker.ts        # Token 追蹤
│   │
│   ├── types/                     # TypeScript 類型定義
│   │   └── index.ts
│   │
│   └── server.ts                  # 應用程式入口
│
├── docs/                          # 文檔
├── cache/                         # 快取目錄
├── package.json
├── tsconfig.json
└── .env
```

## 核心模組

### 1. 認證系統 (Authentication)

**模組**: `controllers/authController.ts`, `middlewares/authMiddleware.ts`, `models/User.ts`

**功能**:

-   使用者註冊與登入
-   JWT Token 管理
-   Email 驗證
-   密碼重置
-   角色權限控制

**詳細說明**: [認證系統](../features/authentication.md)

### 2. 分析引擎 (Analysis Engine)

**模組**: `services/analysis/`, `services/workflow/`, `controllers/analysisController.ts`

**功能**:

-   工作流程生成與執行
-   11 種分析步驟
-   SSE 實時更新
-   API Key 失敗重試
-   Token 使用量追蹤

**詳細說明**: [分析引擎](../features/analysis-engine.md)

### 3. 配置系統 (Configuration)

**模組**: `config/`, `models/AppConfig.ts`, `models/UserConfig.ts`, `services/config/`

**功能**:

-   應用配置管理
-   使用者配置管理
-   API Key 管理
-   市場配置
-   LLM 配置

**詳細說明**: [配置系統](../features/config-system.md)

### 4. 外部整合 (Integrations)

**模組**: `integrations/`

**功能**:

-   Alpha Vantage API 整合
-   yfinance 整合
-   AAStocks 爬蟲
-   Google News 整合
-   快取機制

**詳細說明**: [外部整合](./integrations.md)

### 5. 快取系統 (Cache)

**模組**: `integrations/common/cache.ts`

**功能**:

-   檔案系統快取
-   MongoDB 快取
-   Phase-based 快取分離
-   快取失效策略

**詳細說明**: [快取系統](../features/cache-system.md)

## 資料流

### 分析請求流程

```mermaid
sequenceDiagram
    participant Client as 前端
    participant API as Express API
    participant Auth as 認證中介層
    participant Controller as 分析控制器
    participant Workflow as 工作流程引擎
    participant LLM as LLM 服務
    participant Integration as 外部整合
    participant DB as MongoDB
    participant SSE as SSE 推送

    Client->>API: POST /api/analysis/analyze
    API->>Auth: 驗證 JWT Token
    Auth->>Controller: 已認證
    Controller->>DB: 建立 AnalysisRequest
    Controller->>Client: 回傳 requestId
    Controller->>Workflow: 背景執行分析

    loop 每個分析步驟
        Workflow->>Integration: 取得資料 (快取優先)
        Integration->>Workflow: 回傳資料
        Workflow->>LLM: 呼叫 LLM 分析
        LLM->>Workflow: 回傳分析結果
        Workflow->>DB: 儲存 AnalysisReport
        Workflow->>SSE: 推送狀態更新
        SSE->>Client: 即時更新
    end

    Workflow->>DB: 更新 AnalysisRequest (completed)
    Workflow->>SSE: 推送完成事件
    SSE->>Client: 分析完成
```

### 認證流程

```mermaid
sequenceDiagram
    participant Client as 前端
    participant API as Express API
    participant Controller as 認證控制器
    participant User as User Model
    participant Email as Email 服務
    participant JWT as JWT 工具

    Client->>API: POST /api/auth/register
    API->>Controller: 註冊請求
    Controller->>User: 檢查使用者是否存在
    User->>Controller: 不存在
    Controller->>User: 建立新使用者 (密碼雜湊)
    Controller->>User: 生成 Email 驗證 Token
    Controller->>Email: 發送驗證 Email
    Controller->>JWT: 生成 Access/Refresh Token
    Controller->>Client: 回傳 Token 和使用者資訊
```

## 環境變數

```bash
# Server
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/trading-agent

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your-email@example.com
EMAIL_PASS=your-password
EMAIL_FROM=noreply@example.com

# Frontend
FRONTEND_URL=http://localhost:5173

# LLM (預設配置)
QUICK_LLM_PROVIDER=openai
QUICK_LLM_MODEL=gpt-4o-mini
DEEP_LLM_PROVIDER=openai
DEEP_LLM_MODEL=gpt-4o

# Alpha Vantage
ALPHA_VANTAGE_API_KEY=your-api-key

# Cache
CACHE_USE_PHASE_SEPARATION=true
```

## 啟動流程

### 開發環境

```bash
# 安裝依賴
npm install

# 啟動 MongoDB
mongod

# 啟動開發伺服器
npm run dev
```

### 生產環境

```bash
# 建置
npm run build

# 啟動
npm start
```

## 錯誤處理

### 全域錯誤處理中介層

```typescript
// server/src/middlewares/errorHandler.ts

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error("Error:", err);

    if (err instanceof BadRequestError) {
        return res.status(400).json({
            success: false,
            error: err.message,
        });
    }

    if (err instanceof UnauthorizedError) {
        return res.status(401).json({
            success: false,
            error: err.message,
        });
    }

    // 預設錯誤
    res.status(500).json({
        success: false,
        error: "Internal server error",
    });
};
```

## 日誌

系統使用 `console.log` 和 `console.error` 進行日誌記錄:

```typescript
console.log(`🚀 [${requestId}] Starting analysis...`);
console.log(`✅ Cache hit: ${cachePath}`);
console.log(`❌ Cache miss: ${cachePath}`);
console.error(`❌ Error:`, error);
```

## 效能優化

### 1. 快取策略

-   檔案系統快取外部 API 回應
-   MongoDB 快取分析報告
-   24 小時快取股票搜尋結果

### 2. 背景處理

-   分析請求在背景執行,不阻塞 API 回應
-   使用 SSE 推送即時更新

### 3. 資料庫索引

-   為常用查詢欄位建立索引
-   複合索引加速複雜查詢

### 4. API Key 輪替

-   支援多個 API Key
-   自動失敗重試和 Key 輪替

## 安全性

### 1. 認證與授權

-   JWT Token 認證
-   角色權限控制
-   資源擁有者檢查

### 2. 密碼安全

-   bcrypt 雜湊 (salt rounds: 12)
-   密碼重置 Token 有效期限制

### 3. CORS

-   配置允許的來源
-   限制跨域請求

### 4. 輸入驗證

-   使用驗證中介層
-   防止 SQL/NoSQL 注入

## 相關文檔

-   [資料模型](./data-models.md) - MongoDB 資料模型詳細說明
-   [工作流程系統](./workflow-system.md) - 工作流程架構
-   [外部整合](./integrations.md) - 資料供應商整合
-   [認證系統](../features/authentication.md) - 認證功能說明
-   [分析引擎](../features/analysis-engine.md) - 分析引擎說明
-   [快速開始](../guides/getting-started.md) - 環境設置與啟動

## 效能優化

### 啟動時間優化 (2025-12-10)

**問題**: 伺服器啟動時間約 22 秒，主要由於同步載入大型第三方庫。

**解決方案**:
- 實施懶載入 (Lazy Loading) yahoo-finance2、cheerio、rss-parser 和 playwright
- 新增剖析腳本 (`npm run dev:prof`) 用於 CPU 剖析
- 添加啟動時間測量 (`console.time`)

**結果**: 啟動時間縮短至 <5 秒

**技術細節**:
- yahoo-finance2: 從模組級載入改為函數級懶載入
- cheerio & rss-parser: 在 Google News 整合中懶載入
- playwright: 在 BrowserManager 中懶載入

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.1 | 2025-12-10 | 新增效能優化記錄 | - |
| 1.0 | 2025-12-09 | 初始版本 | - |
