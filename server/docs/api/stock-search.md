# 股票搜尋 API

## GET /api/stock/search

搜尋股票 (需認證)

**查詢參數**:

-   `query` (string, required): 搜尋關鍵字 (股票代碼或公司名稱)

**範例請求**:

```bash
GET /api/stock/search?query=AAPL
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**回應**:

```json
{
    "success": true,
    "data": [
        {
            "symbol": "AAPL",
            "name": "Apple Inc.",
            "type": "Equity",
            "region": "United States",
            "marketOpen": "09:30",
            "marketClose": "16:00",
            "timezone": "UTC-04",
            "currency": "USD",
            "matchScore": "1.0000"
        },
        {
            "symbol": "AAPL.LON",
            "name": "Apple Inc.",
            "type": "Equity",
            "region": "United Kingdom",
            "matchScore": "0.8000"
        }
    ]
}
```

**快取**: 24 小時

**資料來源**: Alpha Vantage SYMBOL_SEARCH API

相關文檔: [股票管理](../features/stock-management.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
