---
description: 專案文檔組織規範與指南
---

# 專案文檔規範 (Documentation Standards)

## 目的

本規範定義了專案文檔的組織結構、命名規範和內容原則，確保文檔的一致性、可維護性和可讀性。

適用於所有使用 Vue 3 + TypeScript (前端) 和 Node.js + Express (後端) 的專案。

---

## 📁 文檔目錄結構

### 傳統專案結構

適用於獨立的前端或後端專案：

```
YourProject/
├── docs/                              # 專案級文檔
│   ├── README.md                      # 專案總覽與導航
│   ├── project-structure.md           # 專案結構說明
│   ├── development-workflow.md        # 開發流程
│   ├── deployment.md                  # 部署指南
│   └── contributing.md                # 貢獻指南
│
├── client/                            # 前端應用
│   └── docs/                          # 前端詳細文檔
│       ├── README.md                  # 前端文檔導航
│       ├── architecture/              # 架構文檔
│       ├── features/                  # 功能文檔
│       ├── components/                # 組件文檔
│       ├── guides/                    # 開發指南
│       └── api/                       # API 使用文檔
│
└── server/                            # 後端應用
    └── docs/                          # 後端詳細文檔
        ├── README.md                  # 後端文檔導航
        ├── architecture/              # 架構文檔
        ├── features/                  # 功能文檔
        ├── api/                       # API 端點文檔
        ├── guides/                    # 開發指南
        └── design/                    # 設計文檔
```

### Monorepo 專案結構（前端多版本管理）

適用於 pnpm workspace monorepo 專案（只包含前端）：

```
YourProject/
├── docs/                              # 專案級文檔（與傳統專案相同）
│   ├── README.md                      # 專案總覽與導航
│   ├── project-structure.md           # 專案結構說明
│   ├── development-workflow.md        # 開發流程
│   ├── deployment.md                  # 部署指南
│   └── contributing.md                # 貢獻指南
│
├── monorepo/                          # 前端 monorepo（取代 client/）
│   └── packages/                      # 所有前端 packages
│       ├── app/                       # App package
│       │   └── docs/                  # App 文檔
│       │       ├── README.md          # App 文檔導航
│       │       ├── architecture/      # 架構文檔
│       │       ├── features/          # 功能文檔
│       │       ├── components/        # 組件文檔
│       │       └── guides/            # 開發指南
│       │
│       ├── web/                       # Web package
│       │   └── docs/                  # Web 文檔
│       │       ├── README.md          # Web 文檔導航
│       │       ├── architecture/      # 架構文檔
│       │       ├── features/          # 功能文檔
│       │       ├── components/        # 組件文檔
│       │       └── guides/            # 開發指南
│       │
│       └── shared/                    # Shared package
│           └── docs/                  # Shared 文檔
│               ├── README.md          # Shared 文檔導航
│               ├── architecture/      # 架構設計
│               ├── api/               # API 說明
│               └── guides/            # 使用指南
│
└── server/                            # 後端應用（獨立專案）
    └── docs/                          # 後端詳細文檔
        ├── README.md                  # 後端文檔導航
        ├── architecture/              # 架構文檔
        ├── features/                  # 功能文檔
        ├── api/                       # API 端點文檔
        ├── guides/                    # 開發指南
        └── design/                    # 設計文檔
```

> [!TIP] > **Monorepo 文檔組織原則**:
>
> -   專案級 `docs/` 與 `monorepo/`、`server/` 同層，存放整體專案文檔
> -   `monorepo/` 只包含前端 packages（app、web、shared）
> -   每個 package 的 `docs/` 存放該 package 的詳細文檔
> -   `server/` 是獨立的後端專案，有自己的 `docs/`

### 文檔分類說明

| 目錄            | 用途         | 內容範例                         |
| --------------- | ------------ | -------------------------------- |
| `architecture/` | 系統架構設計 | 架構概覽、資料流、狀態管理       |
| `features/`     | 功能說明     | 認證系統、支付流程、通知系統     |
| `api/`          | API 文檔     | 端點說明、請求/回應格式          |
| `guides/`       | 開發指南     | 快速開始、新增功能、測試、部署   |
| `design/`       | 設計文檔     | 技術方案、資料模型設計、架構決策 |
| `components/`   | 組件文檔     | UI 組件使用說明、Props、Events   |

---

## 📝 命名規範

### 檔案命名

**使用 kebab-case (小寫 + 連字符)**:

-   ✅ `user-authentication.md`
-   ✅ `payment-integration.md`
-   ✅ `api-error-handling.md`
-   ✅ `getting-started.md`

**避免**:

-   ❌ `UserAuthentication.md` (PascalCase)
-   ❌ `user_authentication.md` (snake_case)
-   ❌ `User Authentication.md` (空格)

### 特殊檔案

以下檔案使用大寫:

-   `README.md` - 目錄導航
-   `CHANGELOG.md` - 變更日誌
-   `CONTRIBUTING.md` - 貢獻指南
-   `LICENSE.md` - 授權條款

---

## 📋 文檔內容原則

### 1. 文檔結構

每個文檔應包含:

```markdown
# 標題

## 概述

簡要說明本文檔的目的和內容

## 目錄 (可選，長文檔使用)

-   [章節一](#章節一)
-   [章節二](#章節二)

## 主要內容

...

## 相關文檔

-   [相關文檔 1](path/to/doc1.md)
-   [相關文檔 2](path/to/doc2.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | YYYY-MM-DD | 初始版本 | -    |
```

> [!IMPORTANT] > **版本歷史為必填項目**，所有文檔都必須包含版本歷史區塊。

### 2. 標題層級

-   `#` - 文檔標題 (每個文檔只有一個)
-   `##` - 主要章節
-   `###` - 子章節
-   `####` - 細節說明 (避免更深層級)

### 3. 程式碼範例

**必須包含**:

-   語言標識
-   註釋說明
-   完整可執行的範例

```typescript
// ✅ 好的範例
// server/src/models/User.ts

import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
    username: string; // 使用者名稱
    email: string; // 電子郵件
}

const UserSchema = new Schema({
    username: { type: String, required: true },
    email: { type: String, required: true },
});

export const User = mongoose.model<IUser>("User", UserSchema);
```

### 4. 連結規範

**內部連結** (相對路徑):

```markdown
-   [架構概覽](../architecture/overview.md)
-   [使用者模型](./user-model.md)
```

**外部連結**:

```markdown
-   [Vue 3 文檔](https://vuejs.org/)
-   [MongoDB 文檔](https://docs.mongodb.com/)
```

**程式碼連結** (使用相對路徑，避免絕對路徑):

```markdown
-   參考 `server/src/models/User.ts`
-   參考 `client/src/composables/useAuth.ts`
```

### 5. 圖表

**使用 Mermaid**:

````markdown
```mermaid
graph TD
    A[開始] --> B[處理]
    B --> C[結束]
```
````

### 6. 表格

**使用 Markdown 表格**:

```markdown
| 欄位     | 類型   | 說明     |
| -------- | ------ | -------- |
| username | string | 使用者名 |
| email    | string | 電子郵件 |
```

---

## 📄 文檔模板

### Architecture 文檔模板

````markdown
# [功能名稱] 架構

## 概述

簡要說明此功能的架構設計

## 核心組件

### 組件一

說明...

### 組件二

說明...

## 資料流

\```mermaid
graph LR
A --> B --> C
\```

## 技術決策

### 為什麼選擇 X?

說明...

## 相關文檔

-   [相關文檔](path/to/doc.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | YYYY-MM-DD | 初始版本 | -    |
````

### Feature 文檔模板

````markdown
# [功能名稱]

## 功能概述

簡要說明此功能的用途

## 使用方式

### 前端使用

\```typescript
// 程式碼範例
\```

### 後端 API

\```
GET /api/endpoint
\```

## 配置選項

| 選項 | 類型 | 預設值 | 說明 |
| ---- | ---- | ------ | ---- |

## 注意事項

-   注意事項 1
-   注意事項 2

## 相關文檔

-   [API 文檔](../api/endpoint.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | YYYY-MM-DD | 初始版本 | -    |
````

### API 文檔模板

````markdown
# [API 名稱] API

## 端點列表

### GET /api/endpoint

**描述**: 端點說明

**請求參數**:

| 參數   | 類型   | 必填 | 說明 |
| ------ | ------ | ---- | ---- |
| param1 | string | 是   | 說明 |

**請求範例**:

\```http
GET /api/endpoint?param1=value
\```

**回應範例**:

\```json
{
"success": true,
"data": []
}
\```

**錯誤碼**:

| 錯誤碼 | 說明     |
| ------ | -------- |
| 400    | 參數錯誤 |

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | YYYY-MM-DD | 初始版本 | -    |
````

### Design 文檔模板

```markdown
# [設計名稱] 設計文檔

## 背景

為什麼需要這個設計?

## 目標

-   目標 1
-   目標 2

## 設計方案

### 方案一

說明...

**優點**:

-   優點 1

**缺點**:

-   缺點 1

### 方案二

說明...

## 推薦方案

說明推薦哪個方案及原因

## 實施計畫

### Phase 1

-   步驟 1
-   步驟 2

### Phase 2

-   步驟 1

## 相關文檔

-   [實施文檔](path/to/doc.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | YYYY-MM-DD | 初始版本 | -    |
```

### Guide 文檔模板

````markdown
# [指南名稱]

## 前置需求

-   需求 1
-   需求 2

## 步驟

### 步驟一: [標題]

說明...

\```bash

# 指令範例

npm install
\```

### 步驟二: [標題]

說明...

## 常見問題

### Q: 問題?

A: 答案

## 下一步

-   [相關指南](path/to/guide.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | YYYY-MM-DD | 初始版本 | -    |
````

---

## 🔄 文檔維護

### 更新時機

**必須更新文檔的情況**:

-   ✅ 新增功能
-   ✅ 修改 API
-   ✅ 變更架構
-   ✅ 修復重要 Bug

**可選更新**:

-   優化現有功能
-   小型重構

### 更新流程

1. **修改程式碼時同步更新文檔**
2. **在 PR 中包含文檔變更**
3. **Code Review 時檢查文檔**

### 文檔審查清單

-   [ ] 標題清晰
-   [ ] 內容完整
-   [ ] 程式碼範例可執行
-   [ ] 連結有效
-   [ ] 格式正確
-   [ ] 無錯別字
-   [ ] **版本歷史已更新**

---

## 📊 文檔品質標準

### 好的文檔特徵

1. **清晰**: 目的明確，結構清楚
2. **完整**: 包含必要的資訊和範例
3. **簡潔**: 避免冗長，重點突出
4. **準確**: 與程式碼保持同步
5. **可操作**: 提供具體的步驟和範例

### 避免的問題

-   ❌ 過時的資訊
-   ❌ 缺少程式碼範例
-   ❌ 無效的連結
-   ❌ 過於簡略或過於詳細
-   ❌ 缺少上下文

---

## 🛠️ 工具與自動化

### Markdown Linter (可選)

使用 `markdownlint` 檢查格式:

```bash
npm install -g markdownlint-cli
markdownlint docs/**/*.md
```

### 連結檢查

使用 `markdown-link-check` 檢查連結:

```bash
npm install -g markdown-link-check
markdown-link-check docs/**/*.md
```

### 文檔生成 (可選)

考慮使用:

-   **VitePress** - Vue 生態系統
-   **Docusaurus** - React 生態系統
-   **MkDocs** - Python 生態系統

---

## 📚 範例參考

### 優秀的開源專案文檔

-   [Vue.js](https://github.com/vuejs/core/tree/main/packages)
-   [Nuxt](https://github.com/nuxt/nuxt/tree/main/docs)
-   [Nest.js](https://github.com/nestjs/nest/tree/master/sample)

---

## 🔍 文檔搜尋

### 快速查找

**按類型查找**:

-   架構設計 → `*/docs/architecture/`
-   功能說明 → `*/docs/features/`
-   API 文檔 → `*/docs/api/`
-   開發指南 → `*/docs/guides/`
-   設計方案 → `server/docs/design/`

**按關鍵字查找**:

```bash
# 在所有文檔中搜尋
grep -r "關鍵字" docs/
grep -r "關鍵字" client/docs/
grep -r "關鍵字" server/docs/
```

---

## ✅ 檢查清單

### 新增文檔時

-   [ ] 選擇正確的目錄
-   [ ] 使用正確的命名規範
-   [ ] 遵循文檔模板
-   [ ] 包含程式碼範例
-   [ ] 添加相關連結
-   [ ] **添加版本歷史區塊**
-   [ ] 更新 README.md 導航

### 修改文檔時

-   [ ] 檢查內容是否與程式碼同步
-   [ ] **更新版本歷史 (新增版本記錄)**
-   [ ] 檢查連結是否有效
-   [ ] 執行 Markdown Linter

---

## 📞 問題回報

如果發現文檔問題:

1. 在 GitHub Issues 中回報
2. 標記為 `documentation`
3. 說明問題位置和建議修改

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-10 | 初始版本 | -    |

---

## 附錄

### A. 常用 Markdown 語法

````markdown
# 標題 1

## 標題 2

### 標題 3

**粗體**
_斜體_
`程式碼`

-   列表項目 1
-   列表項目 2

1. 有序列表 1
2. 有序列表 2

[連結](url)
![圖片](path)

> 引用文字

\```語言
程式碼區塊
\```

| 表格 | 欄位 |
| ---- | ---- |
| 值 1 | 值 2 |
````

### B. Mermaid 圖表範例

**流程圖**:

```mermaid
graph TD
    A[開始] --> B{判斷}
    B -->|是| C[處理]
    B -->|否| D[結束]
    C --> D
```

**時序圖**:

```mermaid
sequenceDiagram
    Client->>Server: 請求
    Server->>Database: 查詢
    Database-->>Server: 結果
    Server-->>Client: 回應
```
