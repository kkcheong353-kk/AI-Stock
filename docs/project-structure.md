# 專案結構

## 專案概述

Trading Agent 是一個股票分析系統,採用前後端分離架構,使用 Vue 3 + TypeScript (前端) 和 Node.js + Express + MongoDB (後端)。

---

## 目錄結構

```
TradingAgent/
├── .agent/                            # Agent 配置與規範
│   ├── standards/                     # 規範文件
│   │   └── documentation.md           # 文檔規範 ⭐
│   └── workflows/                     # 工作流程定義
│
├── docs/                              # 專案級文檔 ⭐ 新建
│   ├── README.md                      # 文檔導航
│   ├── project-structure.md           # 本文件
│   ├── development-workflow.md        # 開發流程
│   ├── deployment.md                  # 部署指南
│   └── contributing.md                # 貢獻指南
│
├── client/                            # 前端應用
│   ├── ARCHITECTURE.md                # 前端架構導航
│   ├── docs/                          # 前端詳細文檔 ⭐ 新建
│   │   ├── README.md                  # 前端文檔導航
│   │   ├── architecture/              # 架構文檔
│   │   ├── features/                  # 功能文檔
│   │   ├── components/                # 組件文檔
│   │   ├── guides/                    # 開發指南
│   │   └── api/                       # API 文檔
│   ├── src/                           # 源代碼
│   │   ├── components/                # Vue 組件
│   │   ├── composables/               # 組合式函數
│   │   ├── views/                     # 頁面組件
│   │   ├── stores/                    # Pinia 狀態管理
│   │   ├── router/                    # Vue Router
│   │   ├── types/                     # TypeScript 類型
│   │   ├── utils/                     # 工具函數
│   │   └── assets/                    # 靜態資源
│   ├── package.json
│   └── vite.config.ts
│
├── server/                            # 後端應用
│   ├── ARCHITECTURE.md                # 後端架構導航
│   ├── docs/                          # 後端詳細文檔 ⭐ 新建
│   │   ├── README.md                  # 後端文檔導航
│   │   ├── architecture/              # 架構文檔
│   │   ├── features/                  # 功能文檔
│   │   ├── api/                       # API 文檔
│   │   ├── guides/                    # 開發指南
│   │   └── design/                    # 設計文檔 ⭐
│   │       ├── stock-management-overview.md    # 股票管理系統總覽
│   │       ├── stock-model-design.md           # Stock 資料模型設計
│   │       └── data-source-strategy.md         # 資料來源策略
│   ├── src/                           # 源代碼
│   │   ├── config/                    # 配置管理
│   │   ├── types/                     # TypeScript 類型
│   │   ├── models/                    # MongoDB 模型
│   │   ├── utils/                     # 工具函數
│   │   ├── services/                  # 業務邏輯服務
│   │   ├── controllers/               # 請求控制器
│   │   ├── middlewares/               # 中間件
│   │   ├── routes/                    # 路由定義
│   │   ├── integrations/              # 外部集成
│   │   └── server.ts                  # 應用入口
│   ├── scripts/                       # 腳本工具
│   ├── package.json
│   └── tsconfig.json
│
├── python/                            # Python 腳本 (舊版,逐步淘汰)
│
├── .gitignore
├── DEPLOYMENT.md                      # 部署文檔
└── DEPLOYMENT_LOCAL.md                # 本地部署文檔
```

---

## 文檔組織

### 三層文檔結構

1. **專案級文檔** (`docs/`)

    - 專案總覽、開發流程、部署指南
    - 適用於所有開發者

2. **前端文檔** (`client/docs/`)

    - 前端架構、組件、功能
    - 適用於前端開發者

3. **後端文檔** (`server/docs/`)
    - 後端架構、API、服務
    - 適用於後端開發者

### 文檔分類

| 分類            | 用途     | 範例                 |
| --------------- | -------- | -------------------- |
| `architecture/` | 架構設計 | 系統架構、資料流     |
| `features/`     | 功能說明 | 認證、分析、股票管理 |
| `api/`          | API 文檔 | 端點、請求/回應      |
| `guides/`       | 開發指南 | 快速開始、新增功能   |
| `design/`       | 設計文檔 | 技術方案、資料模型   |
| `components/`   | 組件文檔 | UI 組件說明          |

---

## 技術棧

### 前端

-   **框架**: Vue 3 (Composition API)
-   **語言**: TypeScript
-   **構建**: Vite 7
-   **路由**: Vue Router 4
-   **狀態**: Pinia
-   **UI**: PrimeVue v4 + Tailwind CSS v4
-   **圖表**: ApexCharts

### 後端

-   **運行時**: Node.js
-   **語言**: TypeScript
-   **框架**: Express.js
-   **資料庫**: MongoDB (Mongoose)
-   **AI/LLM**: Google Gemini (LangChain)
-   **實時**: Server-Sent Events (SSE)

---

## 開發流程

### 本地開發

```bash
# 前端
cd client
npm install
npm run dev      # http://localhost:5173

# 後端
cd server
npm install
npm run build
npm start        # http://localhost:3000
```

### 文檔開發

1. 遵循 [文檔規範](../.agent/standards/documentation.md)
2. 在對應目錄建立文檔
3. 更新 README 導航
4. 在 PR 中包含文檔變更

---

## 相關文檔

-   [文檔規範](../.agent/standards/documentation.md)
-   [前端文檔](../client/docs/README.md)
-   [後端文檔](../server/docs/README.md)
-   [開發流程](./development-workflow.md)
-   [部署指南](./deployment.md)

## 版本歷史

| 版本 | 日期       | 說明                              | 作者 |
| ---- | ---------- | --------------------------------- | ---- |
| 1.1  | 2025-12-09 | 移除舊的 ARCHITECTURE.md 文件引用 | -    |
| 1.0  | 2025-12-09 | 初始版本                          | -    |
