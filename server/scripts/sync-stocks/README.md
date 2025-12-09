# 股票資料同步腳本

## 📋 功能說明

從官方資料來源批量同步股票清單到 MongoDB,大幅提升搜尋效能。

## 📊 資料來源

| 市場      | 資料來源    | 數量       | 同步頻率建議 |
| --------- | ----------- | ---------- | ------------ |
| 美股 (US) | SEC EDGAR   | ~10,000 檔 | 每週一次     |
| 港股 (HK) | 港交所 HKEX | ~17,000 檔 | 每週一次     |
| A 股 (CN) | 新浪財經    | ~5,000 檔  | 每天一次     |

**總計**: ~32,000 檔股票

## 🚀 使用方式

### 手動執行

```bash
# 同步所有市場
npm run sync:stocks

# 只同步美股
npm run sync:us

# 只同步港股
npm run sync:hk

# 只同步 A 股
npm run sync:cn
```

### 執行時間

-   美股: ~2-3 分鐘
-   港股: ~3-5 分鐘 (需要掃描儲存格)
-   A 股: ~2-3 分鐘
-   **全部**: ~7-11 分鐘

## 📁 檔案結構

```
scripts/sync-stocks/
├── index.ts              # 主入口 (同步所有市場)
├── run-sync-us.ts        # 美股獨立執行檔
├── run-sync-hk.ts        # 港股獨立執行檔
├── run-sync-cn.ts        # A 股獨立執行檔
├── sync-us-stocks.ts     # 美股同步邏輯
├── sync-hk-stocks.ts     # 港股同步邏輯
├── sync-cn-stocks.ts     # A 股同步邏輯
├── types.ts              # 型別定義
├── utils/
│   ├── logger.ts         # 日誌工具
│   └── retry.ts          # 重試機制
└── README.md             # 本文檔
```

## 🔧 技術細節

### 美股 (SEC EDGAR)

-   **API**: `https://www.sec.gov/files/company_tickers.json`
-   **格式**: JSON
-   **欄位**: CIK, Ticker, Company Name
-   **特點**: 官方資料,無限制,格式簡單

### 港股 (HKEX)

-   **API**: `https://www.hkex.com.hk/.../ListOfSecurities.xlsx`
-   **格式**: Excel
-   **欄位**: Stock Code, Name of Securities, Category, etc.
-   **特點**:
    -   Excel 的 `!ref` 屬性不準確,需要手動掃描儲存格
    -   使用儲存格掃描找到實際資料範圍 (17,485 行)
    -   標題在第 3 行

### A 股 (新浪財經)

-   **API**: `http://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData`
-   **格式**: JSON (分頁)
-   **市場**: 上海主板、深圳主板、創業板、科創板
-   **特點**:
    -   需要分頁抓取 (每頁 500 筆)
    -   包含即時價格和財務指標
    -   建議加入 200ms 延遲避免反爬蟲

## ⚙️ 環境變數

```bash
# MongoDB 連線字串 (可選,預設為本地)
MONGODB_URI=mongodb://localhost:27017/trading-agent
```

## 📝 資料模型

同步後的資料會儲存到 `stocks` collection,包含以下欄位:

```typescript
{
    symbol: string; // 股票代碼 (美股: AAPL, 港股: 00700, A股: 600519)
    name: string; // 公司名稱
    market: string; // 市場 (US/HK/CN)
    exchange: string; // 交易所
    type: string; // 類型 (stock)
    currency: string; // 幣別 (USD/HKD/CNY)
    dataSource: string; // 資料來源 (sec_edgar/hkex/sina_finance)
    metadata: object; // 額外資訊 (CIK, 市值, PE, PB 等)
    isActive: boolean; // 是否啟用
    lastSyncedAt: Date; // 最後同步時間
    syncStatus: string; // 同步狀態 (success/failed)
}
```

## 🔍 搜尋效能

同步後,股票搜尋效能大幅提升:

-   **同步前**: 500ms (依賴外部 API)
-   **同步後**: 10-50ms (本地 MongoDB)
-   **提升**: **10-50 倍**

## ⚠️ 注意事項

### 美股 (SEC)

-   必須在請求中加入 `User-Agent` header
-   建議使用真實的 email

### 港股 (HKEX)

-   Excel 檔案的 `!ref` 屬性不準確
-   程式會自動掃描 20,000 行找到實際範圍
-   首次執行可能需要較長時間

### A 股 (新浪)

-   API 可能有反爬蟲機制
-   已加入 200ms 延遲
-   避免過於頻繁的請求

## 🐛 故障排除

### MongoDB 連線超時

確保 MongoDB 正在運行:

```bash
# 檢查 MongoDB 狀態
mongosh --eval "db.adminCommand('ping')"
```

### 港股只同步了 5 筆

這是因為 Excel 的 `!ref` 屬性問題。確保使用最新版本的程式碼,已包含儲存格掃描邏輯。

### 新浪 API 返回空資料

可能是網路問題或 API 限制。稍後重試或檢查網路連線。

## 📈 效能優化建議

1. **首次同步**: 建議在離峰時段執行
2. **定期同步**:
    - 美股/港股: 每週一次 (週末)
    - A 股: 每天一次 (收盤後)
3. **MongoDB 索引**: 確保有以下索引
    ```javascript
    db.stocks.createIndex({ market: 1, symbol: 1 }, { unique: true });
    db.stocks.createIndex({ market: 1, isActive: 1, searchCount: -1 });
    ```

## 📚 相關文檔

-   [Stock Model 設計](../../src/models/Stock.ts)
-   [股票搜尋服務](../../src/services/stockSearch.ts)
-   [實作計畫](../../docs/design/stock-sync-implementation-plan.md)

## 🔄 版本歷史

| 版本 | 日期       | 說明                              |
| ---- | ---------- | --------------------------------- |
| 1.0  | 2025-12-10 | 初始版本,支援美股、港股、A 股同步 |
