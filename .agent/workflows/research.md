---
description: 研究分析的標準流程
---

# 研究分析工作流程

## 概述

此 workflow 用於進行技術研究和分析，確保研究結果有系統地記錄並分享。

---

## 步驟

### 0. 識別專案類型

**自動識別專案結構**，根據以下規則判斷專案類型：

| 專案類型            | 識別條件                                          | 研究重點                            |
| ------------------- | ------------------------------------------------- | ----------------------------------- |
| **Monorepo (pnpm)** | 存在 `pnpm-workspace.yaml`                        | 跨 package 共享、依賴管理、建置順序 |
| **Web Frontend**    | 存在 `package.json` 且包含 Vue 相關依賴           | 前端框架、UI 組件、狀態管理         |
| **Backend Service** | 存在 `package.json` 且包含 Express/Fastify/NestJS | 後端框架、資料庫、API 設計          |
| **.NET Desktop**    | 存在 `.csproj` 檔案                               | .NET 框架、WPF、MVVM 模式           |

> [!TIP]
> 根據專案類型，研究時應考慮：
>
> -   **Monorepo**: 是否適合放在 `shared` package？是否需要跨 package 使用？
> -   **Frontend**: 是否符合 Vue 3 + TypeScript + Tailwind + PrimeVue 技術棧？
> -   **Backend**: 是否符合 Node.js + TypeScript + Express + MongoDB 技術棧？
> -   **.NET**: 是否符合 .NET 6+ + C# + WPF + MVVM 架構？

### 1. 定義研究目標

明確研究的目的和範圍:

-   要解決什麼問題?
-   需要調查哪些技術或方案?
-   預期的產出是什麼?
-   **（Monorepo）** 是否需要在多個 package 中使用？

### 2. 收集資訊

從多個來源收集資訊:

-   官方文檔
-   技術部落格
-   開源專案
-   Stack Overflow
-   GitHub Issues

### 3. 分析與比較

如果是比較多個方案:

-   列出各方案的優缺點
-   比較效能、成本、維護性
-   考慮專案需求和限制

**根據專案類型的額外考量**:

#### Monorepo 專案（前端多版本管理）

-   方案是否適合放在 `shared` package？
-   是否需要在多個前端 package（app/web）中使用？
-   是否會增加 package 之間的耦合？
-   建置和部署的影響？
-   如果需要後端支援，後端在獨立的 `server/` 專案中

#### Frontend 專案

-   是否與 Vue 3 + TypeScript 相容？
-   是否符合 Tailwind CSS v4 + PrimeVue v4 技術棧？
-   是否有現成的 Vue 3 Composition API 支援？
-   Bundle size 影響？

#### Backend 專案

-   是否與 Node.js + TypeScript + Express 相容？
-   是否支援 MongoDB + Mongoose？
-   API 設計是否符合 RESTful 規範？
-   效能和擴展性如何？

#### .NET Desktop 專案

-   是否與 .NET 6+ 相容？
-   是否支援 WPF + MVVM 模式？
-   是否有良好的 C# 支援？
-   部署和更新機制？

### 4. 建立研究文檔

建立研究報告 (可使用 artifact):

```markdown
# [研究主題] 研究報告

## 背景

為什麼需要這個研究?

## 研究目標

-   目標 1
-   目標 2

## 調查結果

### 方案一: [名稱]

**優點**:

-   優點 1

**缺點**:

-   缺點 1

**適用場景**:

-   場景 1

### 方案二: [名稱]

...

## 建議

基於研究結果，建議...

## 參考資料

-   [連結 1](url)
-   [連結 2](url)
```

### 5. 討論與決策

與使用者討論研究結果:

-   說明各方案的優缺點
-   提供建議
-   等待使用者決策

### 6. 記錄決策 (如果需要)

如果研究導致技術決策:

-   在 `docs/design/` 建立設計文檔
-   記錄決策理由
-   記錄替代方案

---

## 範例

### 研究狀態管理方案

**研究目標**: 選擇適合的前端狀態管理方案

**調查結果**:

#### 方案一: Pinia

**優點**:

-   Vue 3 官方推薦
-   TypeScript 支援良好
-   API 簡潔

**缺點**:

-   生態系統較小

**適用場景**:

-   Vue 3 專案
-   需要 TypeScript 支援

#### 方案二: Vuex

**優點**:

-   成熟穩定
-   生態系統大

**缺點**:

-   API 較複雜
-   TypeScript 支援較弱

**適用場景**:

-   Vue 2 專案
-   需要豐富的插件

**建議**: 使用 Pinia，因為專案使用 Vue 3 且需要良好的 TypeScript 支援

---

## 注意事項

-   研究要客觀全面
-   記錄資訊來源
-   考慮專案實際需求
-   與使用者充分討論

---

## 相關文檔

-   [文檔規範](../standards/core/documentation.md)
-   [新增功能 Workflow](./add-feature.md)

## 版本歷史

| 版本 | 日期       | 說明               | 作者 |
| ---- | ---------- | ------------------ | ---- |
| 1.0  | 2025-12-10 | 初始版本（通用化） | -    |
