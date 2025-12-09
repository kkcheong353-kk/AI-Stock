# 測試腳本

## 概述

本目錄包含各種整合測試和功能測試腳本,用於驗證外部服務整合和功能正確性。

## 腳本清單

### LLM Provider 測試

| 腳本               | 說明                       | 執行指令 |
| ------------------ | -------------------------- | -------- |
| `test-deepseek.ts` | 測試 DeepSeek LLM Provider | 手動執行 |

### 股票資料測試

| 腳本                            | 說明                     | 執行指令 |
| ------------------------------- | ------------------------ | -------- |
| `test-yfinance-stock.ts`        | 測試 YFinance 股票資料   | 手動執行 |
| `test-yfinance-fundamentals.ts` | 測試 YFinance 基本面資料 | 手動執行 |

### 新聞資料測試

| 腳本                          | 說明                    | 執行指令 |
| ----------------------------- | ----------------------- | -------- |
| `test-aastocks-news.ts`       | 測試 AAStocks 新聞      | 手動執行 |
| `test-aastocks-complete.ts`   | 測試 AAStocks 完整功能  | 手動執行 |
| `test-alpha-vantage-news.ts`  | 測試 Alpha Vantage 新聞 | 手動執行 |
| `test-google-news-json.ts`    | 測試 Google News JSON   | 手動執行 |
| `test-google-news-methods.ts` | 測試 Google News 方法   | 手動執行 |

## 使用方式

所有測試腳本都使用相同的執行方式:

```bash
npx ts-node -r tsconfig-paths/register scripts/test/[腳本名稱].ts
```

### 範例

```bash
# 測試 DeepSeek Provider
npx ts-node -r tsconfig-paths/register scripts/test/test-deepseek.ts

# 測試 YFinance 股票資料
npx ts-node -r tsconfig-paths/register scripts/test/test-yfinance-stock.ts

# 測試 AAStocks 新聞
npx ts-node -r tsconfig-paths/register scripts/test/test-aastocks-news.ts
```

## 測試腳本規範

所有測試腳本都遵循 [測試腳本撰寫規範](../../../.agent/standards/test-scripts.md):

-   ✅ 包含頭部註釋和執行指令
-   ✅ 使用 `-r tsconfig-paths/register`
-   ✅ 載入環境變數
-   ✅ 使用 Emoji 增強輸出可讀性
-   ✅ 包含錯誤處理和建議
-   ✅ 清理資源 (資料庫連接、快取等)

## 注意事項

-   測試腳本需要相應的 API Key 或服務配置
-   某些測試可能會產生實際的 API 呼叫和費用
-   建議在開發環境執行測試

## 相關文檔

-   [測試腳本撰寫規範](../../../.agent/standards/test-scripts.md)
-   [API Key 管理](../../docs/features/api-key-management.md)
-   [開發指南](../../docs/guides/getting-started.md)

## 版本歷史

| 版本 | 日期       | 說明                       | 作者 |
| ---- | ---------- | -------------------------- | ---- |
| 1.0  | 2025-12-10 | 初始版本,重組 scripts 目錄 | -    |
