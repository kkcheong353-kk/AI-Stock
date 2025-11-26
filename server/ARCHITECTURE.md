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
├── llmConfigs.ts     # Google Gemini LLM 配置
├── logger.ts         # Winston 日誌配置
└── marketConfigs.ts  # 市場類型配置
```

**主要功能**：

-   數據庫連接管理
-   LLM 實例創建（快速思考/深度思考模型）
-   市場配置（美股、港股、滬深股等）
-   日誌系統配置

### 📁 types/ - 類型定義

定義所有 TypeScript 接口和枚舉。

```
types/
├── index.ts          # 統一導出所有類型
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

### 📁 models/ - 數據模型

Mongoose 數據模型定義。

```
models/
├── index.ts          # 統一導出所有模型
├── Request.ts        # 分析請求模型
└── Report.ts         # 分析報告模型
```

**數據模型**：

-   `Request` - 存儲分析請求和狀態
-   `Report` - 存儲分析結果和元數據

### 📁 utils/ - 工具函數

通用工具函數和輔助方法。

```
utils/
├── index.ts          # 統一導出所有工具
├── helpers.ts        # 分析輔助函數
├── fileUtils.ts      # 文件操作工具
└── tokenTracker.ts   # Token 使用追蹤
```

**主要工具**：

-   數據清理和格式化
-   文件快取管理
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
├── tools/            # LangChain 工具
│   ├── index.ts      # 統一導出所有工具
│   ├── core_stock_tools.ts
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
-   **Tools**：LangChain 工具集成
-   **Workflow**：工作流程協調和管理

### 📁 controllers/ - 請求控制器

Express 路由控制器。

```
controllers/
├── index.ts          # 統一導出所有控制器
└── analysisController.ts # 分析請求處理
```

**控制器功能**：

-   請求驗證和參數處理
-   工作流程初始化
-   實時狀態流式傳輸

### 📁 middlewares/ - 中間件

Express 中間件組件。

```
middlewares/
├── errorHandler.ts   # 錯誤處理中間件
└── validation.ts     # 請求驗證中間件
```

**中間件功能**：

-   全局錯誤處理
-   請求參數驗證
-   市場類型校驗

### 📁 routes/ - 路由定義

API 路由配置。

```
routes/
├── index.ts          # 主路由配置
└── analysis.ts       # 分析相關路由
```

**路由端點**：

-   `POST /analyze` - 啟動分析
-   `GET /status/:requestId` - 獲取分析狀態

### 📁 integrations/ - 外部集成

第三方服務集成。

```
integrations/
├── index.ts          # 統一導出集成接口
├── alpha_vantage/    # Alpha Vantage 數據供應商
│   └── index.ts      # 供應商註冊
└── yfinance/         # Yahoo Finance 備用供應商
    └── index.ts      # 供應商註冊
```

**集成功能**：

-   數據供應商路由系統
-   供應商優先級管理
-   自動故障轉移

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

這個架構提供了高度的模組化、可維護性和可擴展性，適合複雜的金融分析應用開發。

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

**數據存儲策略**：

-   `Request.workflow` - 只存儲工作流程狀態和元數據
-   `Report` Collection - 專用集合存儲完整報告內容
-   SSE 連接時動態合併數據

**優勢**：

-   ✅ 避免數據重複
-   ✅ Request 文檔更小
-   ✅ 報告可獨立查詢和管理
-   ✅ 支持歷史數據檢索

### SSE 初始狀態同步

`getStatusStream` 控制器已重寫，支持完整狀態同步：

```typescript
export const getStatusStream = async (req: Request, res: Response) => {
  const { requestId } = req.params

  // 1. 查詢 Request 狀態
  const request = await RequestModel.findOne({ requestId })

  // 2. 查詢所有已完成的 Reports
  const reports = await Report.find({ requestId }).sort({ createdAt: 1 })

  // 3. 合併 workflow 和 reports
  const workflowWithReports = request.workflow.map((step) => {
    const report = reports.find(r =>
      r.analysisType === step.analysisType &&
      (r.round || null) === (step.params?.round || null)
    )
    return {
      ...step.toObject(),
      report: report ? { /* report data */ } : null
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

**支持場景**：

-   ✅ 中途連接 - 獲取當前完整狀態
-   ✅ 重新連接 - 恢復所有已完成的報告
-   ✅ 多客戶端 - 每個連接獲得完整狀態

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
```

### 關鍵優勢

1. **完全動態** - 無需前端硬編碼分析類型
2. **狀態同步** - 支持中途連接和重連
3. **數據分離** - Request 和 Report 各司其職
4. **可擴展** - 輕鬆添加新分析類型
5. **歷史追溯** - Report Collection 保留完整歷史
   </content>
   <parameter name="filePath">e:\Project_Repos\KLab\Projects\TradingAgentNew\server\ARCHITECTURE.md
