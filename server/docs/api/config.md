# 配置 API

## 概述

配置 API 分為兩類:

-   **市場配置** (`/api/admin/markets`) - 需要 Admin 權限
-   **使用者配置** (`/api/user-config`) - 一般使用者權限
-   **公開市場資訊** (`/api/markets`) - 需要認證但無需 Admin 權限

## 公開市場 API

### GET /api/markets

取得所有啟用的市場配置 (需認證)

**認證**: 需要

**權限**: 一般使用者

**回應**:

```json
{
    "success": true,
    "data": {
        "markets": [
            {
                "code": "US",
                "name": "美股",
                "nameEn": "US Stock",
                "enabled": true,
                "priority": 1,
                "symbolConfig": {
                    "suffix": "",
                    "validationPattern": "^[A-Z]{1,5}$",
                    "validationMessage": "請輸入 1-5 個大寫英文字母",
                    "example": "AAPL"
                },
                "uiConfig": {
                    "severity": "success",
                    "icon": "pi-dollar",
                    "color": "#10b981"
                },
                "currency": "USD",
                "exchanges": ["NASDAQ", "NYSE"],
                "category": "stock"
            },
            {
                "code": "HK",
                "name": "港股",
                "nameEn": "Hong Kong Stock",
                "enabled": true,
                "priority": 2,
                "symbolConfig": {
                    "suffix": ".HK",
                    "validationPattern": "^\\d{4,5}$",
                    "validationMessage": "請輸入 4-5 位數字",
                    "example": "0700"
                },
                "uiConfig": {
                    "severity": "warning"
                },
                "currency": "HKD",
                "exchanges": ["HKEX"],
                "category": "stock"
            }
        ]
    }
}
```

**說明**:

-   只回傳 `enabled: true` 的市場
-   按 `priority` 排序
-   前端使用此 API 動態生成市場選單

## 市場配置 API (Admin)

### GET /api/admin/markets

取得所有市場配置 (包含停用的市場)

**認證**: 需要

**權限**: Admin

**回應**:

```json
{
    "success": true,
    "data": {
        "markets": [
            {
                "code": "US",
                "name": "美股",
                "nameEn": "US Stock",
                "enabled": true,
                "priority": 1,
                "aliases": ["美國", "USA"],
                "tradingHours": {
                    "open": "09:30",
                    "close": "16:00",
                    "timezone": "America/New_York",
                    "preMarketStart": "04:00",
                    "postMarketEnd": "20:00",
                    "is24x7": false
                },
                "symbolConfig": {
                    "suffix": "",
                    "validationPattern": "^[A-Z]{1,5}$",
                    "validationMessage": "請輸入 1-5 個大寫英文字母",
                    "example": "AAPL"
                },
                "uiConfig": {
                    "severity": "success",
                    "icon": "pi-dollar",
                    "color": "#10b981"
                },
                "currency": "USD",
                "exchanges": ["NASDAQ", "NYSE", "AMEX"],
                "category": "stock"
            }
        ]
    }
}
```

### PUT /api/admin/markets

更新市場配置

**認證**: 需要

**權限**: Admin

**請求**:

```json
{
    "markets": [
        {
            "code": "US",
            "name": "美股",
            "nameEn": "US Stock",
            "enabled": true,
            "priority": 1,
            "aliases": ["美國", "USA"],
            "tradingHours": {
                "open": "09:30",
                "close": "16:00",
                "timezone": "America/New_York",
                "preMarketStart": "04:00",
                "postMarketEnd": "20:00",
                "is24x7": false
            },
            "symbolConfig": {
                "suffix": "",
                "validationPattern": "^[A-Z]{1,5}$",
                "validationMessage": "請輸入 1-5 個大寫英文字母",
                "example": "AAPL"
            },
            "uiConfig": {
                "severity": "success",
                "icon": "pi-dollar",
                "color": "#10b981"
            },
            "currency": "USD",
            "exchanges": ["NASDAQ", "NYSE", "AMEX"],
            "category": "stock"
        }
    ]
}
```

**回應**:

```json
{
    "success": true,
    "message": "市場設定已更新",
    "data": {
        "markets": [
            /* 更新後的市場配置 */
        ]
    }
}
```

**注意**:

-   更新後會自動刷新 `MarketConfigService` 的快取
-   前端會透過 SSE 或輪詢獲取最新配置

## 使用者配置 API

### GET /api/user-config

取得使用者配置 (需認證)

**認證**: 需要

**權限**: 一般使用者

**回應**:

```json
{
    "success": true,
    "data": {
        "userId": "507f1f77bcf86cd799439011",
        "apiKeys": {
            "llm": [],
            "alpha_vantage": []
        },
        "preferences": {
            "defaultMarket": "US",
            "language": "zh-TW",
            "theme": "light"
        },
        "updatedAt": "2025-12-09T10:00:00.000Z"
    }
}
```

### PUT /api/user-config

更新使用者配置 (需認證)

**認證**: 需要

**權限**: 一般使用者

**請求**:

```json
{
    "preferences": {
        "defaultMarket": "TW",
        "theme": "dark"
    }
}
```

**回應**:

```json
{
    "success": true,
    "message": "使用者配置已更新",
    "data": {
        /* 更新後的使用者配置 */
    }
}
```

## 錯誤處理

所有 API 端點都遵循統一的錯誤格式:

```json
{
    "success": false,
    "error": "錯誤訊息",
    "code": "ERROR_CODE"
}
```

常見錯誤碼:

-   `UNAUTHORIZED` - 未認證
-   `FORBIDDEN` - 權限不足
-   `NOT_FOUND` - 資源不存在
-   `VALIDATION_ERROR` - 驗證錯誤
-   `INTERNAL_ERROR` - 伺服器錯誤

## 相關文檔

-   [配置系統](../features/config-system.md) - 配置系統概述
-   [MarketSettings Model](../architecture/data-models.md#marketsettings) - 資料模型說明
-   [API 端點總覽](./endpoints.md) - 所有 API 端點

## 版本歷史

| 版本 | 日期       | 說明                       | 作者 |
| ---- | ---------- | -------------------------- | ---- |
| 3.0  | 2025-12-09 | 新增 /api/markets 公開端點 | -    |
| 2.0  | 2025-12-09 | 更新為新的 Admin API 結構  | -    |
| 1.0  | 2025-12-09 | 初始版本                   | -    |
