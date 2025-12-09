# 資料模型

## 概述

Trading Agent 使用 MongoDB 作為主要資料庫,透過 Mongoose ODM 定義資料模型。系統包含 6 個核心資料模型:User、AnalysisRequest、AnalysisReport、AppConfig、UserConfig 和 Stock。

## User Model

### 用途

儲存使用者帳號資訊、認證資料和權限設定。

### Schema 定義

```typescript
// server/src/models/User.ts

export interface IUser extends Document {
    username: string; // 使用者名稱 (唯一)
    email: string; // Email (唯一)
    password?: string; // 密碼 (雜湊後)
    displayName?: string; // 顯示名稱
    role: "admin" | "user"; // 角色
    tel?: string; // 電話
    isEmailVerified: boolean; // Email 是否已驗證
    emailVerificationToken?: string; // Email 驗證 Token (SHA-256 雜湊)
    emailVerificationExpires?: Date; // Email 驗證 Token 過期時間
    passwordResetToken?: string; // 密碼重置 Token (SHA-256 雜湊)
    passwordResetExpires?: Date; // 密碼重置 Token 過期時間
    createdAt: Date; // 建立時間
    updatedAt: Date; // 更新時間
}

const UserSchema: Schema = new Schema(
    {
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        password: { type: String, required: true },
        displayName: { type: String },
        role: { type: String, enum: ["admin", "user"], default: "user" },
        tel: { type: String },
        isEmailVerified: { type: Boolean, default: false },
        emailVerificationToken: { type: String },
        emailVerificationExpires: { type: Date },
        passwordResetToken: { type: String },
        passwordResetExpires: { type: Date },
    },
    { timestamps: true }
);
```

### 索引

-   `username`: 唯一索引
-   `email`: 唯一索引

### 方法

-   `comparePassword(candidatePassword: string)`: 比對密碼
-   `generateEmailVerificationToken()`: 生成 Email 驗證 Token
-   `generatePasswordResetToken()`: 生成密碼重置 Token

### Pre-save Hook

自動雜湊密碼 (bcrypt, salt rounds: 12)

## AnalysisRequest Model

### 用途

儲存分析請求的狀態、工作流程和執行結果。

### Schema 定義

```typescript
// server/src/models/AnalysisRequest.ts

export interface IAnalysisRequest extends Document {
    requestId: string; // 唯一請求 ID
    userId: ObjectId; // 使用者 ID (ref: User)
    ticker: string; // 股票代碼
    date: Date; // 分析時間
    tradingDate: Date; // 交易日期 (UTC 00:00:00)
    tradingDateStr: string; // 交易日期字串 (YYYY-MM-DD)
    marketDate: Date; // 市場時間 (本地時間)
    marketDateStr: string; // 市場時間字串 (YYYY-MM-DD HH:mm:ss)
    marketType: string; // 市場類型 (動態,由 MarketSettings 定義)
    marketPhase: MarketPhase; // 市場階段
    status: string; // pending | processing | completed | failed
    progress: number; // 進度 (0-100)
    workflow: WorkflowStep[]; // 工作流程步驟
    error?: string; // 錯誤訊息
    tokenUsage: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
    };
    duration?: number; // 執行時間 (毫秒)
    startTime?: Date; // 開始處理時間
    proposal?: ProposalType; // 交易建議 (買入/持有/賣出)
    riskLevel?: number; // 風險等級 (0-100)
    isDeleted: boolean; // 軟刪除標記
    deletedAt?: Date; // 刪除時間
    createdAt: Date;
    updatedAt: Date;
}

interface WorkflowStep {
    id: string; // 步驟 ID
    label: string; // 步驟標籤
    description?: string; // 步驟描述
    analysisType: string; // 分析類型
    status?: string; // idle | processing | completed | failed
    params: {
        llmModel?: "quick" | "deep";
        round?: number;
    };
    reportId?: ObjectId; // 關聯的 AnalysisReport ID
    proposal?: ProposalType;
    riskLevel?: number;
    updatedAt?: Date;
}
```

### 索引

-   `requestId`: 唯一索引
-   `userId`: 索引
-   `ticker`: 索引
-   `marketType`: 索引
-   `marketPhase`: 索引
-   `status`: 索引
-   `isDeleted`: 索引
-   `{ userId: 1, createdAt: -1 }`: 複合索引 (查詢使用者的請求)
-   `{ ticker: 1, tradingDate: 1, marketType: 1 }`: 複合索引

## AnalysisReport Model

### 用途

儲存每個分析步驟的詳細報告,支援快取和重複使用。

### Schema 定義

```typescript
// server/src/models/AnalysisReport.ts

export interface IAnalysisReport extends Document {
    ticker: string; // 股票代碼
    tradingDate: Date; // 交易日期 (UTC 00:00:00)
    tradingDateStr: string; // 交易日期字串
    marketDate: Date; // 市場時間
    marketDateStr: string; // 市場時間字串
    marketType: string; // 市場類型 (動態,由 MarketSettings 定義)
    marketPhase?: MarketPhase; // 市場階段
    phaseTimestamp?: string; // 階段時間戳 (e.g., "09:45")
    analysisType: string; // 分析類型
    content: string; // 分析內容
    proposal?: ProposalType; // 交易建議
    riskLevel?: number; // 風險等級
    metadata: {
        duration: number; // 執行時間 (毫秒)
        tokenUsage: {
            inputTokens: number;
            outputTokens: number;
            totalTokens: number;
        };
        finishReason: string; // LLM 完成原因
        avgLogprobs: any; // 平均 log 機率
    };
    rawData: any; // 原始資料
    round?: number; // 辯論回合數
    createdAt: Date;
    updatedAt: Date;
}
```

### 索引

-   `{ ticker: 1, tradingDate: 1, analysisType: 1, round: 1 }`: 複合索引 (快取查詢)
-   `marketPhase`: 索引
-   `marketType`: 索引
-   `proposal`: 索引
-   `riskLevel`: 索引

## AppConfig Model

### 用途

儲存應用程式的全域配置,適用於所有使用者。

### Schema 定義

```typescript
// server/src/models/AppConfig.ts

export interface IAppConfig extends Document {
    MAX_DEBATE_ROUNDS: number; // 多空辯論回合數 (預設: 2)
    MAX_RISK_DEBATE_ROUNDS: number; // 風險辯論回合數 (預設: 1)
    markets: {
        US: MarketConfig;
        TW: MarketConfig;
        HK: MarketConfig;
    };
    CACHE_USE_PHASE_SEPARATION: boolean; // 是否使用階段分離快取
    updatedAt: Date;
}

interface MarketConfig {
    timezone: string; // 時區
    tradingHours: {
        open: string; // 開盤時間
        close: string; // 收盤時間
    };
    characteristics: string; // 市場特性描述
}
```

### 預設值

系統會在首次啟動時建立預設配置。

## UserConfig Model

### 用途

儲存使用者的個人化配置,包括 API Keys 和偏好設定。

### Schema 定義

```typescript
// server/src/models/UserConfig.ts

export interface IUserConfig extends Document {
    userId: ObjectId; // 使用者 ID (ref: User)
    apiKeys: {
        llm: ApiKeyConfig[]; // LLM API Keys
        alpha_vantage: ApiKeyConfig[]; // Alpha Vantage API Keys
    };
    preferences: {
        defaultMarket: string; // 預設市場 (動態,由 MarketSettings 定義)
        language: string; // 語言
        theme: string; // 主題
    };
    updatedAt: Date;
}

interface ApiKeyConfig {
    id: string; // Key ID
    provider: string; // 供應商 (openai, anthropic, etc.)
    key: string; // API Key (加密儲存)
    isActive: boolean; // 是否啟用
    lastUsed?: Date; // 最後使用時間
    failCount: number; // 失敗次數
}
```

### 索引

-   `userId`: 唯一索引

## Stock Model

### 用途

儲存股票基本資訊、市場數據和使用統計,支援本地快取和搜尋優化。

### Schema 定義

```typescript
// server/src/models/Stock.ts

export interface IStock extends Document {
    // 基本資訊
    symbol: string; // 股票代碼 (標準化格式)
    name: string; // 公司名稱
    nameEn?: string; // 英文名稱
    nameZh?: string; // 中文名稱
    market: string; // 市場類型 (動態,由 MarketSettings 定義)

    // 市場數據
    exchange: string; // 交易所 (NASDAQ, NYSE, HKEX, etc.)
    currency: string; // 交易貨幣 (USD, HKD, CNY)
    type: string; // 證券類型 (stock, etf, index, fund)

    // 元數據
    metadata?: {
        sector?: string; // 產業類別
        industry?: string; // 行業
        country?: string; // 國家
        marketCap?: number; // 市值
        description?: string; // 公司簡介
    };

    // 搜尋優化
    searchTerms: string[]; // 搜尋關鍵字
    aliases: string[]; // 別名

    // 狀態管理
    isActive: boolean; // 是否啟用
    isDelisted: boolean; // 是否已下市
    delistedDate?: Date; // 下市日期

    // 資料來源
    dataSource: string; // 資料來源 (yfinance, alpha_vantage, manual)
    lastSyncedAt?: Date; // 最後同步時間
    syncStatus?: "success" | "failed" | "pending";

    // 使用統計
    searchCount: number; // 被搜尋次數
    analysisCount: number; // 被分析次數
    lastSearchedAt?: Date; // 最後被搜尋時間
    lastAnalyzedAt?: Date; // 最後被分析時間

    createdAt: Date;
    updatedAt: Date;
}
```

### 索引

-   `symbol`: 索引
-   `market`: 索引
-   `isActive`: 索引
-   `type`: 索引
-   `{ market: 1, symbol: 1 }`: 複合唯一索引
-   `{ market: 1, isActive: 1, searchCount: -1 }`: 複合索引 (搜尋優化)
-   `{ syncStatus: 1, lastSyncedAt: 1 }`: 複合索引 (同步狀態查詢)
-   `{ name: "text", nameZh: "text" }`: 全文搜尋索引

### 方法

**Instance Methods**:

-   `incrementSearchCount()`: 增加搜尋計數
-   `incrementAnalysisCount()`: 增加分析計數
-   `markAsDelisted(date?: Date)`: 標記為已下市

**Static Methods**:

-   `search(query: string, market?: string, limit?: number)`: 智能搜尋股票
-   `getPopular(market?: string, limit?: number)`: 獲取熱門股票
-   `updateSyncStatus(symbols: string[], status, error?)`: 批量更新同步狀態

## 資料關聯

```mermaid
erDiagram
    User ||--o{ AnalysisRequest : creates
    User ||--o| UserConfig : has
    AnalysisRequest ||--o{ AnalysisReport : contains
    AnalysisRequest {
        ObjectId userId FK
        WorkflowStep[] workflow
    }
    WorkflowStep {
        ObjectId reportId FK
    }
    AnalysisReport {
        string ticker
        Date tradingDate
        string analysisType
    }
    User {
        ObjectId _id PK
        string username UK
        string email UK
    }
    UserConfig {
        ObjectId userId FK
        ApiKeyConfig[] apiKeys
    }
```

## 軟刪除

### AnalysisRequest

使用軟刪除機制,不實際刪除資料:

```typescript
// 軟刪除
await AnalysisRequest.updateOne({ _id: requestId }, { isDeleted: true, deletedAt: new Date() });

// 查詢時排除已刪除
const requests = await AnalysisRequest.find({
    userId,
    isDeleted: false,
});
```

## 時間戳

所有模型都使用 Mongoose 的 `timestamps` 選項,自動管理 `createdAt` 和 `updatedAt` 欄位。

## 相關文檔

-   [認證系統](../features/authentication.md) - User Model 使用說明
-   [分析引擎](../features/analysis-engine.md) - AnalysisRequest 和 AnalysisReport 使用說明
-   [配置系統](../features/config-system.md) - AppConfig 和 UserConfig 使用說明
-   [後端架構概覽](./overview.md) - 整體架構說明

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-09 | 初始版本 | -    |
