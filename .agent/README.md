# Agent Documentation Structure

本目錄 (`.agent`) 存放專案的技術規範、實作指南與開發標準。旨在確保開發過程中的一致性，並提供 AI Agent 或開發者明確的參考依據。

## 資料夾結構

### 📂 `instructions/` (實作指南)

存放具體的「功能實作」或「流程處理」指南。當需要實作特定功能時，應優先參考此處文件。

-   **`backend-error-handling.md`**: 後端 API 錯誤處理的標準流程、HTTP 狀態碼使用規範及 Error Response 格式。
-   **`frontend-error-handling.md`**: 前端全域錯誤捕獲、Toast 通知顯示及錯誤日誌記錄的實作方式。
-   **`sse-implementation.md`**: Server-Sent Events (SSE) 的即時資料串流實作標準 (包含重連機制)。
-   **`dark-mode-implementation.md`**: 前端 Dark Mode (深色模式) 的實作規範，針對 Tailwind CSS v4 與 PrimeVue v4 的整合設定。

### 📂 `standards/` (技術規範)

存放「定義型」的技術標準與約定。這些文件定義了系統的基礎架構與數據格式。

-   **`api-response-format.md`**: 定義 RESTful API 的標準請求與回應 JSON 格式。
-   **`database-schema-guidelines.md`**: 資料庫 Schema 設計準則、命名慣例與關聯設計規範。
-   **`workflows/`**: (若有) 定義特定自動化工作流的步驟文件。

## 使用說明

1. **新功能開發**: 開發前請先查閱 `instructions` 是否有相關的實作指南。
2. **架構設計**: 設計資料庫或 API 時，務必遵循 `standards` 中的規範。
3. **新增文件**:
    - 若是關於「如何做某個功能」 (How-to)，請放入 `instructions`。
    - 若是關於「定義某個格式或規則」 (Definition)，請放入 `standards`。
