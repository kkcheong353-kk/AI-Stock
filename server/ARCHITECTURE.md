# Trading Agents - Server Architecture

## 架構概述

這是一個使用 TypeScript 和 Express.js 構建的模組化交易分析服務器，採用分層架構設計，實現了完整的股票分析工作流程。

## 核心架構原則

-   **模組化設計**：每個目錄負責單一職責
-   **統一導出**：所有主要目錄都提供 `index.ts` 進行統一導出
-   **類型安全**：使用 TypeScript 確保類型安全
-   **依賴注入**：通過配置和接口實現鬆耦合

## 目錄結構

```
server/src/
├── config/           # 配置管理
├── types/            # 類型定義
├── models/           # 數據模型
├── utils/            # 工具函數
├── services/         # 業務邏輯服務
├── controllers/      # 請求控制器
├── middlewares/      # 中間件
├── routes/           # 路由定義
├── integrations/     # 外部集成
└── server.ts         # 應用程序入口
```

## 詳細說明

### 📁 config/ - 配置管理

集中管理所有配置，包括數據庫、LLM、日誌和市場配置。

```
config/
├── index.ts          # 統一導出所有配置
├── database.ts       # MongoDB 數據庫連接
├── env.ts            # 環境變數管理
├── llmConfigs.ts     # Google Gemini LLM 配置
├── logger.ts         # Winston 日誌配置
└── marketConfigs.ts  # 市場類型配置
```

**主要功能**：

-   數據庫連接管理
-   環境變數集中管理和驗證
-   LLM 實例創建（快速思考/深度思考模型）
-   市場配置（美股、港股、滬深股等）
-   日誌系統配置

### 📁 types/ - 類型定義

定義所有 TypeScript 接口和枚舉。

```
types/
├── index.ts          # 統一導出所有類型
├── api.ts            # API 相關類型
├── common.ts         # 通用類型（TokenUsage, AnalysisMetadata）
├── market.ts         # 市場相關類型（MarketType, MarketConfig）
├── analysis.ts       # 分析相關類型（AnalysisResult, AnalysisContext）
└── workflow.ts       # 工作流程類型（WorkflowStep）
```

**主要類型**：

-   `TokenUsage` - Token 使用統計
-   `MarketType` - 市場類型枚舉
-   `AnalysisResult` - 分析結果結構
-   `WorkflowStep` - 工作流程步驟定義
-   `ApiResponse` - API 響應格式

### 📁 models/ - 數據模型

Mongoose 數據模型定義。

```
models/
├── index.ts          # 統一導出所有模型
├── AnalysisRequest.ts # 分析請求模型
├── AnalysisReport.ts  # 分析報告模型
├── AppConfig.ts       # 應用配置模型
├── User.ts            # 用戶模型
└── UserConfig.ts      # 用戶配置模型
```

**數據模型**：

-   `AnalysisRequest` - 存儲分析請求和狀態
-   `AnalysisReport` - 存儲分析結果和元數據
-   `AppConfig` - 應用全局配置（API Keys、LLM 設定等）
-   `User` - 用戶帳號和認證信息
-   `UserConfig` - 用戶個人化配置

### 📁 utils/ - 工具函數

通用工具函數和輔助方法。

```
utils/
├── index.ts          # 統一導出所有工具
├── cache.ts          # 快取管理工具
├── errors.ts         # 自定義錯誤類別
├── helpers.ts        # 分析輔助函數
├── jwtUtils.ts       # JWT 認證工具
└── tokenTracker.ts   # Token 使用追蹤
```

**主要工具**：

-   數據清理和格式化
-   快取管理（文件系統和 MongoDB）
-   自定義錯誤類別（BadRequestError, NotFoundError 等）
-   JWT Token 生成和驗證
-   Token 使用統計
-   LLM 響應處理

### 📁 services/ - 業務邏輯服務

核心業務邏輯，按功能模組化。

```
services/
├── analysis/         # 分析函數集合
│   ├── index.ts      # 統一導出所有分析函數
│   ├── marketAnalysis.ts
│   ├── newsAnalysis.ts
│   ├── fundamentalsAnalysis.ts
│   ├── bullAnalysis.ts
│   ├── bearAnalysis.ts
│   ├── researchManager.ts
│   ├── trader.ts
│   ├── riskyAnalysis.ts
│   ├── safeAnalysis.ts
│   ├── neutralAnalysis.ts
│   └── riskJudge.ts
├── config/           # 配置服務
│   ├── ApiKeyManager.ts      # API Key 管理
│   ├── AppConfigService.ts   # 應用配置服務
│   └── UserConfigService.ts  # 用戶配置服務
├── emailService.ts   # 郵件發送服務
├── tools/            # LangChain 工具
│   ├── index.ts      # 統一導出所有工具
│   ├── core_stock_tools.ts
│   ├── fundamental_data_tools.ts
│   ├── news_data_tools.ts
│   └── technical_indicators_tools.ts
└── workflow/         # 工作流程管理
    ├── index.ts      # 統一導出
    ├── generators.ts # 工作流程生成
    ├── executors.ts  # 分析執行
    ├── managers.ts   # 狀態管理
    └── helpers.ts    # 輔助函數
```

**服務層級**：

-   **Analysis**：11 個專業分析函數
-   **Config**：配置管理服務（API Keys、應用配置、用戶配置）
-   **Email**：郵件通知服務
-   **Tools**：LangChain 工具集成（股票數據、基本面、新聞、技術指標）
-   **Workflow**：工作流程協調和管理

### 📁 controllers/ - 請求控制器

Express 路由控制器。

```
controllers/
├── index.ts          # 統一導出所有控制器
├── analysisController.ts # 分析請求處理
└── authController.ts     # 認證控制器
```

**控制器功能**：

-   **Analysis**: 請求驗證和參數處理、工作流程初始化、實時狀態流式傳輸
-   **Auth**: 用戶註冊、登入、Token 管理

### 📁 middlewares/ - 中間件

Express 中間件組件。

```
middlewares/
├── authMiddleware.ts  # JWT 認證中間件
├── authValidation.ts  # 認證請求驗證
├── errorHandler.ts    # 錯誤處理中間件
└── validation.ts      # 請求驗證中間件
```

**中間件功能**：

-   **Auth**: JWT Token 驗證、用戶權限檢查
-   **Validation**: 請求參數驗證、市場類型校驗、認證數據驗證
-   **Error Handling**: 全局錯誤處理、自定義錯誤響應

### 📁 routes/ - 路由定義

API 路由配置。

```
routes/
├── index.ts          # 主路由配置
├── analysis.ts       # 分析相關路由
├── appConfig.ts      # 應用配置路由
├── auth.ts           # 認證路由
└── userConfig.ts     # 用戶配置路由
```

**主要路由端點**：

**分析相關** (`/api/analysis`):

-   `POST /analyze` - 啟動新分析
-   `GET /status/:requestId` - SSE 狀態流
-   `GET /requests` - 獲取分析歷史
-   `POST /retry/:requestId` - 重試分析
-   `DELETE /:requestId` - 刪除分析請求

**認證相關** (`/api/auth`):

-   `POST /register` - 用戶註冊
-   `POST /login` - 用戶登入
-   `POST /refresh` - 刷新 Token

**配置相關**:

-   `GET /api/app-config` - 獲取應用配置
-   `PUT /api/app-config` - 更新應用配置
-   `GET /api/user-config` - 獲取用戶配置
-   `PUT /api/user-config` - 更新用戶配置

### 📁 integrations/ - 外部集成

第三方服務集成。

```
integrations/
├── index.ts          # 統一導出集成接口
├── alpha_vantage/    # Alpha Vantage 數據供應商
│   ├── alpha_vantage_common.ts
│   ├── alpha_vantage_fundamentals.ts
│   ├── alpha_vantage_indicators.ts
│   ├── alpha_vantage_market.ts
│   └── index.ts
├── common/           # 共用集成工具
│   ├── cache.ts      # 集成層快取
│   ├── dataProvider.ts # 數據供應商抽象
│   └── index.ts
├── google/           # Google 服務集成
│   ├── google_news.ts # Google News 爬蟲
│   └── index.ts
└── yfinance/         # Yahoo Finance 備用供應商
    ├── yfinance_fundamentals.ts
    ├── yfinance_indicators.ts
    ├── yfinance_market.ts
    └── index.ts
```

**集成功能**：

-   **數據供應商**: Alpha Vantage (主要)、Yahoo Finance (備用)
-   **新聞來源**: Google News 爬蟲
-   **供應商路由**: 自動故障轉移、優先級管理
-   **快取系統**: 集成層數據快取、減少 API 調用

## 工作流程

### 分析流程

1. **請求接收** → `controllers/analysisController.ts`
2. **參數驗證** → `middlewares/validation.ts`
3. **工作流程生成** → `services/workflow/generators.ts`
4. **分析執行** → `services/workflow/executors.ts`
5. **狀態更新** → `services/workflow/managers.ts`
6. **結果保存** → MongoDB + 文件快取

### 數據流

```
Client Request → Routes → Controllers → Services → Integrations → External APIs
                      ↓
                Middlewares (Validation, Error Handling)
                      ↓
                Real-time Updates (SSE)
```

## 技術棧

-   **運行時**：Node.js
-   **語言**：TypeScript
-   **Web 框架**：Express.js
-   **數據庫**：MongoDB (Mongoose)
-   **AI/LLM**：Google Gemini (LangChain)
-   **日誌**：Winston + Morgan
-   **實時通信**：Server-Sent Events (SSE)
-   **快取**：文件系統 + MongoDB

## 環境配置

### 必需環境變數

```bash
# 數據庫
MONGODB_URI=mongodb://localhost:27017/tradingagent

# LLM
GOOGLE_GENAI_API_KEY=your_api_key

# 虛擬模式（可選）
VIRTUAL_MODE_MARKET=true
VIRTUAL_MODE_NEWS=true
# ... 其他虛擬模式
```

### 開發設置

```bash
npm install
npm run build
npm start
```

## 設計模式

-   **工廠模式**：LLM 實例創建
-   **策略模式**：數據供應商路由
-   **觀察者模式**：實時狀態更新
-   **倉儲模式**：數據持久化
-   **中介者模式**：工作流程協調

## 擴展指南

### 添加新分析類型

1. 在 `services/analysis/` 中創建新分析函數
2. 在 `services/workflow/generators.ts` 中註冊 handler
3. 更新 `services/analysis/index.ts` 導出

### 添加新數據供應商

1. 在 `integrations/` 中創建供應商目錄
2. 實現供應商接口
3. 在供應商 `index.ts` 中註冊到路由系統

### 添加新配置

1. 在 `config/` 中添加配置檔案
2. 更新 `config/index.ts` 導出
3. 在需要的地方注入配置

這個架構提供了高度的模組化、可維護性和可擴展性,適合複雜的金融分析應用開發。

## 認證系統

### 架構設計

系統採用 **JWT (JSON Web Token)** 認證機制,支持用戶註冊、登入和權限管理。

### 核心組件

**Models**:

-   `User` - 用戶帳號模型 (username, email, password hash, role)
-   支持角色: `admin` (管理員) 和 `user` (一般用戶)

**Controllers**:

-   `authController.ts` - 處理註冊、登入、Token 刷新

**Middlewares**:

-   `authMiddleware.ts` - JWT Token 驗證、用戶身份提取
-   `authValidation.ts` - 註冊/登入數據驗證

**Utils**:

-   `jwtUtils.ts` - Token 生成和驗證工具

### 認證流程

```
1. 用戶註冊 → POST /api/auth/register
   - 驗證用戶數據
   - 密碼加密 (bcrypt)
   - 創建用戶記錄

2. 用戶登入 → POST /api/auth/login
   - 驗證憑證
   - 生成 JWT Token
   - 返回 Token 和用戶信息

3. 受保護的請求
   - 攜帶 JWT Token (Authorization: Bearer <token>)
   - authMiddleware 驗證 Token
   - 提取用戶信息注入 req.user
   - 執行業務邏輯
```

### 權限控制

-   **Public Routes**: `/api/auth/register`, `/api/auth/login`
-   **Protected Routes**: 所有分析和配置相關端點
-   **Admin Only**: 應用配置管理 (`/api/app-config`)

---

## 配置管理系統

### 雙層配置架構

系統實作了**應用配置**和**用戶配置**的分離管理:

#### 1. 應用配置 (AppConfig)

**用途**: 全局系統配置,影響所有用戶

**管理權限**: 僅限 Admin

**配置項目**:

-   **API Keys**:
    -   LLM Keys - 支援多 Provider (Google, DeepSeek, OpenAI, Anthropic)
    -   Data Keys - 市場數據供應商 (Alpha Vantage, Yahoo Finance)
-   **LLM 設定**: Role 預設參數 (quick/deep)、模型配置
-   **系統參數**: 快取設定、分析參數、虛擬模式等

**存儲**: MongoDB `AppConfig` Collection (單例模式)

**服務**: `AppConfigService.ts` - 提供配置讀取、更新、驗證

#### 2. 用戶配置 (UserConfig)

**用途**: 用戶個人化設定 (需要跨設備同步的設定)

**管理權限**: 用戶自己

**配置項目**:

-   **分析偏好** (`analysisPreferences`):
    -   `defaultMarket`: 預設市場 (US / HK / TW)
    -   `autoExport`: 自動匯出 PDF
-   **通知設定** (`notifications`):
    -   `email`: Email 通知
    -   `browser`: 瀏覽器通知
    -   `analysisComplete`: 分析完成通知
    -   `errors`: 錯誤通知
-   **數據設定** (`dataSettings`):
    -   `retentionDays`: 數據保留天數
    -   `enableCache`: 啟用快取

**存儲**: MongoDB `UserConfig` Collection (每用戶一條記錄)

**服務**: `UserConfigService.ts` - 提供用戶配置 CRUD

**注意**: UI 偏好設定 (theme, language) 已移至前端 localStorage,不再儲存在後端

### API Key 管理

**ApiKeyManager** 提供統一的 API Key 管理，支援多 Provider 和角色導向的 Key 選擇：

#### 架構流程圖

```mermaid
graph TD
    A[createQuickThinkingLLM] --> B[ApiKeyManager.getNextLLMKey role=quick]
    C[createDeepThinkingLLM] --> D[ApiKeyManager.getNextLLMKey role=deep]

    B --> E{篩選 Keys}
    D --> E

    E --> F[roles 包含 quick/deep]
    E --> G[isActive = true]
    E --> H[errorCount < 5]
    E --> I[未超過 dailyLimit]

    F & G & H & I --> J[Round-robin 選擇]

    J --> K[回傳 Key + Provider + Model + 參數]

    K --> L[LLMProviderFactory.createInstance]

    L --> M{Provider?}
    M -->|google| N[ChatGoogleGenerativeAI]
    M -->|deepseek| O[ChatOpenAI + baseURL]
    M -->|openai| P[ChatOpenAI]
```

#### 架構設計

**雙層 Key 結構**:

-   **LLM Keys** (`apiKeys.llm[]`) - 支援多個 AI 模型供應商
    -   Provider: `google`, `deepseek`, `openai`, `anthropic`
    -   Model: 每個 Key 可指定不同的模型 (如 `gemini-2.0-flash-exp`)
    -   Roles: 支援 `quick` (快速思考) 和 `deep` (深度思考) 角色分配
    -   LLM Config: 可自訂 `temperature`, `maxOutputTokens` 等參數
-   **Data Keys** (`apiKeys.data[]`) - 市場數據供應商
    -   Provider: `alphaVantage`, `yahooFinance`
    -   簡化結構，專注於數據獲取

#### 核心功能

```typescript
// 根據角色獲取 LLM Key (支援輪詢和故障轉移)
const llmKey = await ApiKeyManager.getNextLLMKey("quick");
// 返回: { key, provider, model, llmConfig, ... }

// 獲取 Data API Key
const dataKey = await ApiKeyManager.getNextDataKey("alphaVantage");

// Key 使用追蹤
await ApiKeyManager.incrementUsage("llm", keyId);
await ApiKeyManager.reportInvalidKey("llm", keyId);
```

#### 智能選擇邏輯

**篩選條件**:

1. ✅ 角色匹配 - Key 的 `roles` 陣列包含請求的角色
2. ✅ 啟用狀態 - `isActive === true`
3. ✅ 錯誤限制 - `errorCount < 5`
4. ✅ 用量限制 - 未超過 `dailyLimit`

**輪詢策略**:

-   Round-robin 在符合條件的 Keys 之間輪詢
-   自動故障轉移到下一個可用 Key
-   支援跨 Provider 的智能切換

#### 參數繼承

```typescript
// 優先級: Key 自訂參數 > Role 預設參數
temperature: key.llmConfig?.temperature ?? roleDefaults[role].temperature;
maxOutputTokens: key.llmConfig?.maxOutputTokens ?? roleDefaults[role].maxOutputTokens;
```

**優勢**:

-   ✅ 動態更新 API Keys 無需重啟服務
-   ✅ 支援多 Provider 混合使用
-   ✅ 角色導向的智能選擇
-   ✅ 自動故障轉移和負載均衡
-   ✅ 細粒度的參數控制
-   ✅ 使用追蹤和錯誤監控

### 配置路由

**應用配置** (`/api/app-config`):

-   `GET /` - 獲取應用配置 (Admin only)
-   `PUT /` - 更新應用配置 (Admin only)

**用戶配置** (`/api/user-config`):

-   `GET /` - 獲取當前用戶配置
-   `PUT /notifications` - 更新通知設定
-   `PUT /data-settings` - 更新數據設定
-   `POST /reset` - 重置為預設值

**已移除端點**:

-   ~~`PUT /preferences`~~ - UI 偏好 (theme/language) 已移至前端 localStorage

---

## 動態工作流程架構（最新更新）

### WorkflowStep 增強

`WorkflowStep` 接口已增強，支持完全動態的工作流程：

```typescript
interface WorkflowStep {
    id: string;
    label: string;
    status: "idle" | "processing" | "completed" | "failed";
    description?: string;
    analysisType: string; // 新增：用於動態識別和匹配
    params?: {
        // 新增：步驟參數
        modelType?: string;
        round?: number;
    };
    updatedAt?: Date;
}
```

**關鍵改進**：

-   `analysisType` - 用於匹配 Report Collection 中的報告
-   `params` - 存儲步驟特定參數（如辯論輪次）
-   移除 `report` 字段 - 避免數據重複

### Report Collection 數據分離

**數據存儲策略**:

-   `Request.workflow` - 只存儲工作流程狀態和元數據
-   `Report` Collection - 專用集合存儲完整報告內容
-   SSE 連接時動態合併數據

**優勢**:

-   ✅ 避免數據重複
-   ✅ Request 文檔更小
-   ✅ 報告可獨立查詢和管理
-   ✅ 支持歷史數據檢索

### SSE 初始狀態同步

`getStatusStream` 控制器已重寫,支持完整狀態同步:

```typescript
export const getStatusStream = async (req: Request, res: Response) => {
  const { requestId } = req.params

  // 1. 查詢 Request 狀態
  const request = await RequestModel.findOne({ requestId })

  // 2. 查詢所有已完成的 Reports
  const reports = await Report.find({ requestId }).sort({ createdAt: 1 })

  // 3. 從 workflow 中收集所有 reportId
  const reportIds = request.workflow.map((step) => step.reportId).filter((id) => id)

  // 4. 查詢所有相關的 Reports
  const reports = await AnalysisReport.find({ _id: { $in: reportIds } })

  // 5. 合併 workflow 和 reports (使用 reportId 匹配)
  const workflowWithReports = request.workflow.map((step) => {
    const report = step.reportId
      ? reports.find((r) => r._id.equals(step.reportId))
      : null
    return {
      ...step.toObject(),
      report: report ? {
        content: report.content,
        proposal: report.proposal,
        riskLevel: report.riskLevel,
        metadata: report.metadata,
        rawData: report.rawData
      } : null
    }
  })

  // 4. 發送初始狀態
  res.write(`data: ${JSON.stringify({
    type: "initial",
    workflow: workflowWithReports,
    status: request.status,
    tokenUsage: /* ... */
  })}\n\n`)

  // 5. 註冊監聽器接收後續更新
  statusEmitter.on(`status:${requestId}`, listener)
}
```

**支持場景**:

-   ✅ 中途連接 - 獲取當前完整狀態
-   ✅ 重新連接 - 恢復所有已完成的報告
-   ✅ 多客戶端 - 每個連接獲得完整狀態

### SSE 心跳機制

為了防止長時間執行的分析步驟導致 SSE 連接超時,實作了心跳機制:

```typescript
export const getStatusStream = async (req: Request, res: Response) => {
    // 心跳機制: 每 30 秒發送一次心跳以保持連接活躍
    const heartbeatInterval = setInterval(() => {
        res.write(`:heartbeat\n\n`); // SSE 註釋格式,不會觸發前端 onmessage
    }, 30000); // 30 秒

    try {
        // ... 分析流程處理

        // 在所有結束情況下清除心跳計時器
        req.on("close", () => {
            clearInterval(heartbeatInterval);
        });
    } catch (error) {
        clearInterval(heartbeatInterval);
        // ... 錯誤處理
    }
};
```

**技術細節**:

-   **心跳間隔**: 30 秒 (小於前端 45 秒的超時設定)
-   **心跳格式**: `:heartbeat\n\n` (SSE 註釋格式)
-   **透明處理**: 不會觸發前端 `onmessage` 事件
-   **資源清理**: 在連接結束時自動清除計時器

**解決的問題**:

-   ✅ 防止長時間分析步驟導致連接超時
-   ✅ 保持 SSE 連接活躍狀態
-   ✅ 避免 "No activity within 45000 milliseconds" 錯誤
-   ✅ 不影響前端現有邏輯

### SSE 事件結構

#### Initial State Event

```typescript
{
  type: "initial",
  workflow: WorkflowStep[],  // 包含已完成的 reports
  status: string,
  tokenUsage: TokenUsage,
  error?: string
}
```

#### Incremental Update Event

```typescript
{
  type: "update",
  stepUpdate: {
    stepId: string,
    stepStatus: string,
    report: AnalysisResult
  },
  tokenUsage: TokenUsage,
  status?: string,
  error?: string
}
```

#### Error Event

```typescript
{
  type: "error",
  error: string
}
```

### 數據流（更新）

```
Client Request → POST /analyze
    ↓
Generate Workflow (with analysisType + params)
    ↓
Return { requestId, workflow }
    ↓
Client → GET /events/:requestId (SSE)
    ↓
Server:
  1. Query Request (workflow status)
  2. Query Reports (completed reports)
  3. Merge workflow + reports
  4. Send initial state
  5. Start heartbeat (every 30s)
    ↓
Background Processing:
  - Execute analysis steps
  - Save to Report Collection
  - Emit update events
    ↓
Client receives:
  - initial: Complete state
  - update: Incremental changes
  - error: Error notifications
  - heartbeat: Keep-alive signals
```

### 關鍵優勢

1. **完全動態** - 無需前端硬編碼分析類型
2. **狀態同步** - 支持中途連接和重連
3. **數據分離** - Request 和 Report 各司其職
4. **可擴展** - 輕鬆添加新分析類型
5. **歷史追溯** - Report Collection 保留完整歷史
6. **連接穩定** - 心跳機制確保長時間連接不中斷
