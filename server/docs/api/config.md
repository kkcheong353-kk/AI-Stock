# 配置 API

## 概述

配置 API 分為兩類：

-   **應用配置** (`/api/admin/config/*`) - 需要 Admin 權限
-   **使用者配置** (`/api/user-config`) - 一般使用者權限

## 應用配置 API (Admin)

### GET /api/admin/config

取得完整應用配置 (需認證, Admin 權限)

**回應**:

```json
{
    "success": true,
    "data": {
        "virtualModes": {
            "quickThinking": { "enabled": true },
            "deepThinking": { "enabled": true }
        },
        "analysisParams": {
            "MAX_DEBATE_ROUNDS": 2,
            "MAX_RISK_DEBATE_ROUNDS": 1
        },
        "dataFormats": {
            "STOCK_DATA_INTERVAL": "1d",
            "STOCK_DATA_LOOKBACK_DAYS": 90
        },
        "cacheSettings": {
            "CACHE_USE_PHASE_SEPARATION": true
        },
        "apiKeys": {
            "llm": [
                /* ... */
            ],
            "data": [
                /* ... */
            ]
        }
    }
}
```

### PUT /api/admin/config/virtualModes

更新虛擬模式設定

**請求**:

```json
{
    "quickThinking": { "enabled": true },
    "deepThinking": { "enabled": false }
}
```

### PUT /api/admin/config/analysisParams

更新分析參數設定

**請求**:

```json
{
    "MAX_DEBATE_ROUNDS": 3,
    "MAX_RISK_DEBATE_ROUNDS": 2
}
```

### PUT /api/admin/config/dataFormats

更新數據格式設定

**請求**:

```json
{
    "STOCK_DATA_INTERVAL": "1h",
    "STOCK_DATA_LOOKBACK_DAYS": 60
}
```

### PUT /api/admin/config/cacheSettings

更新快取設定

**請求**:

```json
{
    "CACHE_USE_PHASE_SEPARATION": false
}
```

### POST /api/admin/config/reset

重置為預設配置

**回應**:

```json
{
    "success": true,
    "message": "配置已重置為預設值"
}
```

## 市場設定 API (Admin)

### GET /api/admin/markets

取得市場設定列表

**回應**:

```json
{
    "markets": [
        {
            "code": "US",
            "name": "美股",
            "nameEn": "US Stock",
            "enabled": true,
            "priority": 1,
            "aliases": [],
            "tradingHours": {
                "open": "09:30",
                "close": "16:00",
                "timezone": "America/New_York"
            },
            "currency": "USD",
            "exchanges": ["NASDAQ", "NYSE"]
        }
    ]
}
```

### PUT /api/admin/markets

更新市場設定

**請求**:

```json
{
    "markets": [
        {
            "code": "US",
            "name": "美股",
            "enabled": true
            /* ... */
        }
    ]
}
```

## API 金鑰管理 (Admin)

### GET /api/admin/config/api-keys

取得所有 API 金鑰

**回應**:

```json
{
    "success": true,
    "data": {
        "llm": [
            {
                "_id": "...",
                "provider": "google",
                "model": "gemini-2.0-flash-exp",
                "key": "***...***",
                "roles": ["quick"],
                "isActive": true,
                "usageCount": 10,
                "errorCount": 0
            }
        ],
        "data": [
            /* ... */
        ]
    }
}
```

### POST /api/admin/config/api-keys

新增 API 金鑰

**請求**:

```json
{
    "keyType": "llm",
    "provider": "google",
    "key": "AIza...",
    "model": "gemini-2.0-flash-exp",
    "roles": ["quick", "deep"]
}
```

### PUT /api/admin/config/api-keys/:id

更新 API 金鑰

**請求**:

```json
{
    "isActive": false,
    "model": "gemini-2.5-flash-lite"
}
```

### DELETE /api/admin/config/api-keys/:id

刪除 API 金鑰

## 使用者配置 API

### GET /api/user-config

取得使用者配置 (需認證)

**回應**:

```json
{
    "success": true,
    "data": {
        "userId": "507f1f77bcf86cd799439011",
        "preferences": {
            "defaultMarket": "US",
            "language": "zh-TW",
            "theme": "light"
        }
    }
}
```

### PUT /api/user-config

更新使用者配置 (需認證)

**請求**:

```json
{
    "preferences": {
        "defaultMarket": "TW",
        "theme": "dark"
    }
}
```

## 相關文檔

-   [配置系統](../features/config-system.md)
-   [API Key 管理](../features/api-key-management.md)
-   [市場設定](../features/config-system.md#市場設定)

## 版本歷史

| 版本 | 日期       | 說明                      | 作者 |
| ---- | ---------- | ------------------------- | ---- |
| 2.0  | 2025-12-09 | 更新為新的 Admin API 結構 | -    |
| 1.0  | 2025-12-09 | 初始版本                  | -    |
