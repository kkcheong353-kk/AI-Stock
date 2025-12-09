# Agent Documentation Structure

本目錄 (`.agent`) 存放專案的技術規範、實作指南與開發標準。旨在確保開發過程中的一致性,並提供 AI Agent 或開發者明確的參考依據。

## 資料夾結構

### 📂 `instructions/` (實作指南)

存放具體的「功能實作」或「流程處理」指南。當需要實作特定功能時,應優先參考此處文件。

-   **`backend-error-handling.md`**: 後端 API 錯誤處理的標準流程、HTTP 狀態碼使用規範及 Error Response 格式。
-   **`frontend-error-handling.md`**: 前端全域錯誤捕獲、Toast 通知顯示及錯誤日誌記錄的實作方式。
-   **`sse-implementation.md`**: Server-Sent Events (SSE) 的即時資料串流實作標準 (包含重連機制)。
-   **`dark-mode-implementation.md`**: 前端 Dark Mode (深色模式) 的實作規範,針對 Tailwind CSS v4 與 PrimeVue v4 的整合設定。

### 📂 `standards/` (技術規範)

存放「定義型」的技術標準與約定。這些文件定義了系統的基礎架構與數據格式。

-   **`api-response-format.md`**: 定義 RESTful API 的標準請求與回應 JSON 格式。
-   **`database-schema-guidelines.md`**: 資料庫 Schema 設計準則、命名慣例與關聯設計規範。
-   **`documentation.md`**: 專案文檔組織規範與指南。
-   **`solo-dev.md`**: ⭐ 一人開發的簡化規範 (Commit 規範、文檔更新規則、與 AI Agent 互動技巧)。

### 📂 `workflows/` (工作流程)

定義特定開發任務的標準流程,可透過 `/workflow-name` 指令快速執行。

-   **`research.md`**: ⭐ 研究分析的標準流程 (在決定是否修改前進行調查和評估)。
-   **`add-feature.md`**: ⭐ 新增功能的標準流程 (包含實作步驟、文檔更新檢查清單)。
-   **`create-script.md`**: ⭐ 建立測試或工具腳本的標準流程 (遵循腳本撰寫規範)。
-   **`improve-feature.md`**: ⭐ 改善現有功能的標準流程 (效能優化、UX 改善、重構)。
-   **`fix-bug.md`**: ⭐ 修復錯誤的標準流程 (包含錯誤定位、修復步驟、常見錯誤類型)。
-   **`update-docs.md`**: ⭐ 更新文檔的標準流程 (標記為 `// turbo-all` 可自動執行)。

## 使用說明

### 1. 新功能開發

開發前請先查閱 `instructions` 是否有相關的實作指南。

### 2. 架構設計

設計資料庫或 API 時,務必遵循 `standards` 中的規範。

### 3. 與 AI Agent 協作 ⭐ 推薦

-   **查看**: `standards/solo-dev.md` - 一人開發的最佳實踐
-   **使用 Workflow**: 透過以下指令快速執行標準流程
    -   `/research [研究主題]` - 研究分析 (決定前先調查)
    -   `/add-feature [功能名稱]` - 新增功能
    -   `/create-script [腳本名稱]` - 建立測試/工具腳本
    -   `/improve-feature [功能名稱]` - 改善現有功能
    -   `/fix-bug [錯誤描述]` - 修復錯誤
    -   `/update-docs [文檔名稱]` - 更新文檔

### 4. 新增文件

-   若是關於「如何做某個功能」 (How-to),請放入 `instructions`。
-   若是關於「定義某個格式或規則」 (Definition),請放入 `standards`。
-   若是關於「標準開發流程」 (Workflow),請放入 `workflows`。

## 快速開始

對於一人開發,建議從這裡開始:

1. 📖 閱讀 [一人開發規範](./standards/solo-dev.md)
2. 🔄 使用 Workflows 加速開發
3. 📚 參考 [文檔規範](./standards/documentation.md) 撰寫文檔

## 版本歷史

| 版本 | 日期       | 說明                              |
| ---- | ---------- | --------------------------------- |
| 1.4  | 2025-12-09 | 新增 create-script workflow       |
| 1.3  | 2025-12-09 | 新增 research workflow            |
| 1.2  | 2025-12-09 | 新增 improve-feature workflow     |
| 1.1  | 2025-12-08 | 新增一人開發規範和 3 個 workflows |
| 1.0  | 2025-12-08 | 初始版本,包含文檔規範             |
