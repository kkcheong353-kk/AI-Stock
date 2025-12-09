# Scripts 腳本目錄

## 概述

本目錄包含專案的各種腳本工具,按功能分類到不同的子目錄中。

## 目錄結構

```
scripts/
├── database/          # 資料庫操作 (備份、還原、種子資料)
├── maintenance/       # 維護清理 (清理過期資料)
├── config/            # 配置管理 (初始化、驗證)
├── test/              # 測試腳本 (整合測試、功能測試)
├── sync-stocks/       # 股票同步 (從官方來源同步股票清單)
└── migrations/        # 資料遷移 (資料庫結構變更)
```

## 快速導航

### 資料庫操作

詳見 [database/README.md](database/README.md)

-   備份資料庫: `npm run backup:db`
-   還原資料庫: `npm run restore:db`
-   初始化使用者: `npm run seed:users`
-   初始化股票: `npm run seed:stocks`

### 維護清理

詳見 [maintenance/README.md](maintenance/README.md)

-   清理孤立報告: `npm run cleanup:reports`
-   清理軟刪除請求: `npm run cleanup:requests`

### 配置管理

詳見 [config/README.md](config/README.md)

-   初始化配置: `npm run config:init`
-   驗證配置: `npm run config:verify`

### 股票同步

詳見 [sync-stocks/README.md](sync-stocks/README.md)

-   同步所有市場: `npm run sync:stocks`
-   同步美股: `npm run sync:us`
-   同步港股: `npm run sync:hk`
-   同步 A 股: `npm run sync:cn`

### 測試腳本

詳見 [test/README.md](test/README.md)

所有測試腳本使用相同的執行方式:

```bash
npx ts-node -r tsconfig-paths/register scripts/test/[腳本名稱].ts
```

### 資料遷移

詳見 [migrations/](migrations/)

資料庫結構變更的遷移腳本。

## 腳本開發規範

### 測試腳本

遵循 [測試腳本撰寫規範](../../.agent/standards/test-scripts.md):

-   檔案命名: `test-[功能名稱].ts`
-   包含執行指令註釋
-   使用 `-r tsconfig-paths/register`
-   包含錯誤處理和建議
-   清理資源 (資料庫連接、快取等)

### 文檔規範

遵循 [文檔規範](../../.agent/standards/documentation.md):

-   使用 kebab-case 命名
-   包含概述和版本歷史
-   提供清晰的使用範例

## 相關文檔

-   [專案結構](../docs/project-structure.md)
-   [開發指南](../docs/guides/getting-started.md)
-   [測試腳本規範](../../.agent/standards/test-scripts.md)
-   [文檔規範](../../.agent/standards/documentation.md)

## 版本歷史

| 版本 | 日期       | 說明                    | 作者 |
| ---- | ---------- | ----------------------- | ---- |
| 2.0  | 2025-12-10 | 重組目錄結構,按功能分類 | -    |
| 1.0  | 2025-12-09 | 初始版本                | -    |
