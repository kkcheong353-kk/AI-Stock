# 後端文檔

## 📚 文檔分類

### [架構文檔](./architecture/)

系統架構設計和技術決策

-   [架構概覽](./architecture/overview.md) - 後端整體架構
-   [資料模型](./architecture/data-models.md) - MongoDB 資料模型
-   [工作流程系統](./architecture/workflow-system.md) - 分析工作流程
-   [SSE 實作](./architecture/sse-implementation.md) - 實時更新實作架構 ⭐ 新功能
-   [API Key 系統](./architecture/api-key-system.md) - API Key 管理架構 ⭐ 新功能
-   [外部整合](./architecture/integrations.md) - 資料供應商整合

### [功能文檔](./features/)

各功能模組的說明

-   [認證系統](./features/authentication.md) - JWT 認證與授權
-   [分析引擎](./features/analysis-engine.md) - 股票分析引擎
-   [股票管理](./features/stock-management.md) - 股票資料管理 ⭐ 新功能
-   [實時更新](./features/realtime-updates.md) - SSE 實時更新功能 ⭐ 新功能
-   [API Key 管理](./features/api-key-management.md) - 多 Provider API Key 管理 ⭐ 新功能
-   [配置系統](./features/config-system.md) - 應用配置管理
-   [快取系統](./features/cache-system.md) - 資料快取機制

### [API 文檔](./api/)

API 端點說明

-   [API 端點總覽](./api/endpoints.md) - 所有 API 端點
-   [認證 API](./api/authentication.md) - 認證相關 API
-   [分析 API](./api/analysis.md) - 分析相關 API
-   [股票搜尋 API](./api/stock-search.md) - 股票搜尋 API ⭐ 新功能
-   [股票管理 API](./api/stock-management.md) - 股票管理 API ⭐ 新功能
-   [配置 API](./api/config.md) - 配置管理 API

### [開發指南](./guides/)

開發相關指南

-   [快速開始](./guides/getting-started.md) - 環境設置與啟動
-   [新增分析類型](./guides/adding-analysis.md) - 如何新增分析類型
-   [新增資料供應商](./guides/adding-vendor.md) - 如何新增資料供應商
-   [部署指南](./guides/deployment.md) - 部署流程

### [設計文檔](./design/)

技術方案與設計文檔

-   [股票管理系統](./design/stock-management-overview.md) - 股票管理系統總覽 ⭐ 新功能
-   [Stock 資料模型](./design/stock-model-design.md) - Stock 資料模型設計 ⭐ 新功能
-   [資料來源策略](./design/data-source-strategy.md) - 股票資料來源策略 ⭐ 新功能
-   [股票同步腳本實作計畫](./design/stock-sync-implementation-plan.md) - 官方資料來源同步腳本 ⭐ 新功能
-   [快取策略](./design/cache-strategy.md) - 快取策略設計

---

## 🚀 快速連結

-   [返回主文檔](../../docs/README.md)
-   [前端文檔](../../client/docs/README.md)
-   [架構總覽](../ARCHITECTURE.md)

---

## 📝 文檔規範

請參考 [文檔規範](../../.agent/standards/documentation.md)

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-09 | 初始版本 | -    |
