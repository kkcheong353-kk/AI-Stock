# 全域 .agent 模板

## 📁 目錄結構

```
.agent-global-template/
├── README.md                   # 本文件（模板結構說明）
├── DEVELOPER_GUIDE.md          # 開發者指南（如何與 AI Agent 協作）
│
├── standards/                  # 技術規範
│   ├── core/                   # 核心規範（3個）
│   │   ├── development.md      # 核心開發規範
│   │   ├── commit-guidelines.md # Git Commit 規範
│   │   └── documentation.md    # 文檔撰寫規範
│   │
│   ├── api/                    # API 規範（2個）
│   │   ├── development.md      # API 設計與開發
│   │   └── response-format.md  # API Response 格式
│   │
│   ├── backend/                # 後端規範（3個）
│   │   ├── database-schema.md  # 資料庫 Schema 設計
│   │   ├── error-handling.md   # 錯誤處理策略
│   │   └── test-scripts.md     # 測試腳本規範
│   │
│   └── frontend/               # 前端規範（4個）
│       ├── error-handling.md   # 錯誤處理策略
│       ├── tailwindcss.md      # Tailwind CSS 規範
│       ├── dark-mode.md        # 深色模式實作
│       └── sse-implementation.md # SSE 實作指南
│
└── workflows/                  # 工作流程（6個）
    ├── add-feature.md          # 新增功能流程
    ├── fix-bug.md              # 修復錯誤流程
    ├── update-docs.md          # 更新文檔流程
    ├── research.md             # 研究分析流程
    ├── improve-feature.md      # 改善功能流程
    └── create-script.md        # 建立腳本流程
```

---

## 📋 規範文件說明

### 核心規範（必讀）

#### standards/core/development.md

-   語言與溝通規範（代碼英文、註釋繁中、溝通繁中）
-   技術棧偏好（Vue 3, TypeScript, Node.js, .NET）
-   專案類型自動識別
-   模組化原則
-   AI Agent 協作規範

#### standards/core/commit-guidelines.md

-   Git Commit Message 格式
-   Commit Types 定義（feat, fix, docs, refactor, perf, test, chore, style）
-   禁止自動提交規則
-   正確與錯誤範例

#### standards/core/documentation.md

-   文檔目錄結構
-   命名規範（kebab-case）
-   文檔內容原則
-   必填章節（概述、相關文檔、版本歷史）
-   文檔模板

---

### API 規範

#### standards/api/development.md

-   API 設計原則
-   RESTful 規範
-   請求/回應格式
-   錯誤處理
-   認證與授權

#### standards/api/response-format.md

-   標準 API Response 格式（Envelope Pattern）
-   成功回應範例
-   錯誤回應範例
-   HTTP Status Code 使用規範

---

### 後端規範

#### standards/backend/database-schema.md

-   資料庫命名規範
-   Schema 設計原則
-   索引策略
-   資料類型選擇
-   MongoDB/Mongoose 最佳實踐

#### standards/backend/error-handling.md

-   Express.js 錯誤處理策略
-   統一回應格式
-   自訂錯誤類別
-   Controller/Service 層責任
-   錯誤處理中介軟體

#### standards/backend/test-scripts.md

-   測試腳本撰寫標準
-   檔案命名規範
-   標準模板
-   資源清理
-   輸出格式

---

### 前端規範

#### standards/frontend/error-handling.md

-   Vue 3 錯誤處理策略
-   統一 try-catch 模式
-   useErrorHandler composable
-   錯誤訊息翻譯（vue-i18n）

#### standards/frontend/tailwindcss.md

-   Tailwind CSS v4 使用規範
-   Utility-First 原則
-   @apply 使用禁令
-   深色模式實作
-   PrimeVue PassThrough

#### standards/frontend/dark-mode.md

-   Tailwind CSS v4 + PrimeVue v4 深色模式
-   統一 .dark class 機制
-   useTheme composable
-   常見問題與除錯

#### standards/frontend/sse-implementation.md

-   Server-Sent Events 實作規範
-   EventSourcePolyfill 使用
-   Token 驗證
-   自動重連邏輯
-   資源優化與清理

---

## 🔄 工作流程說明

### workflows/add-feature.md

新增功能的標準流程，包含：

-   記錄需求
-   設計資料模型
-   實作後端 API
-   實作前端組件
-   測試與文檔更新

### workflows/fix-bug.md

修復錯誤的標準流程，包含：

-   重現問題
-   定位根本原因
-   實作修復
-   測試與文檔更新

### workflows/update-docs.md

更新文檔的標準流程，包含：

-   確認需要更新的文檔
-   更新文檔內容
-   檢查文檔品質
-   更新版本歷史

### workflows/research.md

研究分析的標準流程，包含：

-   定義研究目標
-   收集資訊
-   分析與比較
-   建立研究文檔

### workflows/improve-feature.md

改善功能的標準流程，包含：

-   確認改善目標
-   分析現況
-   設計改善方案
-   實作與測試

### workflows/create-script.md

建立腳本的標準流程，包含：

-   確認腳本目的
-   選擇腳本位置
-   建立腳本檔案
-   測試與文檔

---

## 🎯 適用專案類型

本模板主要適用於：

-   Vue 3 + TypeScript 前端專案
-   Node.js + Express 後端專案
-   .NET 6+ WPF 桌面應用
-   使用 MongoDB 的專案
-   使用 Tailwind CSS v4 的專案

---

## 📝 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-10 | 初始版本 | -    |
