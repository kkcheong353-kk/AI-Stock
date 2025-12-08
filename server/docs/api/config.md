# 配置 API

## GET /api/config/app

取得應用配置 (需認證, Admin 權限)

**回應**:

```json
{
    "success": true,
    "data": {
        "MAX_DEBATE_ROUNDS": 2,
        "MAX_RISK_DEBATE_ROUNDS": 1,
        "CACHE_USE_PHASE_SEPARATION": true,
        "markets": {
            "US": {
                "timezone": "America/New_York",
                "tradingHours": {
                    "open": "09:30",
                    "close": "16:00"
                },
                "characteristics": "美國股市特性..."
            },
            "TW": {
                /* ... */
            },
            "HK": {
                /* ... */
            }
        }
    }
}
```

## PUT /api/config/app

更新應用配置 (需認證, Admin 權限)

**請求**:

```json
{
    "MAX_DEBATE_ROUNDS": 3,
    "CACHE_USE_PHASE_SEPARATION": false
}
```

## GET /api/config/user

取得使用者配置 (需認證)

**回應**:

```json
{
    "success": true,
    "data": {
        "userId": "507f1f77bcf86cd799439011",
        "apiKeys": {
            "llm": [
                {
                    "id": "key_1",
                    "provider": "openai",
                    "key": "sk-***",
                    "isActive": true,
                    "failCount": 0
                }
            ],
            "alpha_vantage": []
        },
        "preferences": {
            "defaultMarket": "US",
            "language": "zh-TW",
            "theme": "light"
        }
    }
}
```

## PUT /api/config/user

更新使用者配置 (需認證)

**請求**:

```json
{
    "apiKeys": {
        "llm": [
            {
                "id": "key_1",
                "provider": "openai",
                "key": "sk-proj-...",
                "isActive": true
            }
        ]
    },
    "preferences": {
        "defaultMarket": "TW",
        "theme": "dark"
    }
}
```

相關文檔: [配置系統](../features/config-system.md), [API Key 管理](../features/api-key-management.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
