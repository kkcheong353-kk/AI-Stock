# 維護清理腳本

## 概述

本目錄包含定期維護和清理任務的腳本,用於清理過期或無效的資料,保持資料庫健康。

## 腳本清單

| 腳本                               | 說明               | 執行指令                   |
| ---------------------------------- | ------------------ | -------------------------- |
| `cleanup-orphaned-reports.ts`      | 清理孤立的分析報告 | `npm run cleanup:reports`  |
| `cleanup-soft-deleted-requests.ts` | 清理軟刪除的請求   | `npm run cleanup:requests` |
| `cleanup-unsupported-stocks.ts`    | 清理不支援的股票   | 手動執行                   |

## 使用方式

### 清理孤立的報告

```bash
# 乾跑模式 (只顯示會刪除的資料,不實際刪除)
npm run cleanup:reports:dry

# 實際執行清理
npm run cleanup:reports
```

### 清理軟刪除的請求

```bash
npm run cleanup:requests
```

### 清理不支援的股票

```bash
npx ts-node --transpile-only scripts/maintenance/cleanup-unsupported-stocks.ts
```

## 建議執行頻率

-   **孤立報告**: 每週一次
-   **軟刪除請求**: 每月一次
-   **不支援股票**: 按需執行

## 注意事項

-   清理操作會永久刪除資料,建議先執行乾跑模式
-   建議在離峰時段執行
-   執行前建議先備份資料庫

## 相關文檔

-   [資料庫備份](../database/README.md)
-   [專案結構](../../docs/project-structure.md)

## 版本歷史

| 版本 | 日期       | 說明                       | 作者 |
| ---- | ---------- | -------------------------- | ---- |
| 1.0  | 2025-12-10 | 初始版本,重組 scripts 目錄 | -    |
