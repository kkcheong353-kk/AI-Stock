# API 端點總覽

## 基礎資訊

**Base URL**: `http://localhost:3000/api`

**認證方式**: JWT Bearer Token

**回應格式**: JSON

## 通用回應格式

### 成功回應

```json
{
    "success": true,
    "data": {
        /* 回應資料 */
    }
}
```

### 錯誤回應

```json
{
    "success": false,
    "error": "錯誤訊息"
}
```

## 端點分類

### 認證 API (`/auth`)

| 端點                          | 方法 | 說明               | 認證 |
| ----------------------------- | ---- | ------------------ | ---- |
| `/auth/register`              | POST | 註冊新使用者       | ❌   |
| `/auth/login`                 | POST | 使用者登入         | ❌   |
| `/auth/verify-email/:token`   | GET  | 驗證 Email         | ❌   |
| `/auth/forgot-password`       | POST | 請求重置密碼       | ❌   |
| `/auth/reset-password/:token` | POST | 重置密碼           | ❌   |
| `/auth/resend-verification`   | POST | 重新發送驗證 Email | ✅   |
| `/auth/me`                    | GET  | 取得目前使用者資訊 | ✅   |
| `/auth/profile`               | PUT  | 更新使用者資料     | ✅   |

詳細說明: [認證 API](./authentication.md)

### 分析 API (`/analysis`)

| 端點                             | 方法   | 說明                    | 認證 |
| -------------------------------- | ------ | ----------------------- | ---- |
| `/analysis/analyze`              | POST   | 開始新分析              | ✅   |
| `/analysis/requests`             | GET    | 取得使用者的分析請求    | ✅   |
| `/analysis/requests/:id`         | GET    | 取得單一分析請求        | ✅   |
| `/analysis/status-stream`        | GET    | SSE 狀態串流 (單一請求) | ✅   |
| `/analysis/user-requests-stream` | GET    | SSE 狀態串流 (所有請求) | ✅   |
| `/analysis/re-analyze/:id`       | POST   | 重新分析                | ✅   |
| `/analysis/requests/:id`         | DELETE | 刪除分析請求 (軟刪除)   | ✅   |

詳細說明: [分析 API](./analysis.md)

### 股票搜尋 API (`/stock`)

| 端點            | 方法 | 說明     | 認證 |
| --------------- | ---- | -------- | ---- |
| `/stock/search` | GET  | 搜尋股票 | ✅   |

詳細說明: [股票搜尋 API](./stock-search.md)

### 市場資訊 API (`/markets`)

| 端點       | 方法 | 說明                   | 認證 |
| ---------- | ---- | ---------------------- | ---- |
| `/markets` | GET  | 取得所有啟用的市場配置 | ✅   |

詳細說明: [配置 API](./config.md#公開市場-api)

### 配置 API (`/config`)

| 端點           | 方法 | 說明           | 認證 | 權限  |
| -------------- | ---- | -------------- | ---- | ----- |
| `/config/app`  | GET  | 取得應用配置   | ✅   | Admin |
| `/config/app`  | PUT  | 更新應用配置   | ✅   | Admin |
| `/config/user` | GET  | 取得使用者配置 | ✅   | -     |
| `/config/user` | PUT  | 更新使用者配置 | ✅   | -     |

詳細說明: [配置 API](./config.md)

### 管理員 API (`/admin`)

所有管理員 API 需要 Admin 權限。

#### 應用配置 (`/admin/config`)

| 端點                           | 方法   | 說明              | 認證 | 權限  |
| ------------------------------ | ------ | ----------------- | ---- | ----- |
| `/admin/config`                | GET    | 取得完整應用配置  | ✅   | Admin |
| `/admin/config/virtualModes`   | PUT    | 更新虛擬模式設定  | ✅   | Admin |
| `/admin/config/analysisParams` | PUT    | 更新分析參數設定  | ✅   | Admin |
| `/admin/config/dataFormats`    | PUT    | 更新數據格式設定  | ✅   | Admin |
| `/admin/config/dataLookback`   | PUT    | 更新數據回溯設定  | ✅   | Admin |
| `/admin/config/cacheSettings`  | PUT    | 更新快取設定      | ✅   | Admin |
| `/admin/config/api-keys`       | GET    | 取得 API 金鑰列表 | ✅   | Admin |
| `/admin/config/api-keys`       | POST   | 新增 API 金鑰     | ✅   | Admin |
| `/admin/config/api-keys/:id`   | PUT    | 更新 API 金鑰     | ✅   | Admin |
| `/admin/config/api-keys/:id`   | DELETE | 刪除 API 金鑰     | ✅   | Admin |
| `/admin/config/reset`          | POST   | 重置為預設配置    | ✅   | Admin |

#### 市場設定 (`/admin/markets`)

| 端點             | 方法 | 說明             | 認證 | 權限  |
| ---------------- | ---- | ---------------- | ---- | ----- |
| `/admin/markets` | GET  | 取得市場設定列表 | ✅   | Admin |
| `/admin/markets` | PUT  | 更新市場設定     | ✅   | Admin |

#### 股票管理 (`/admin/stocks`)

| 端點                  | 方法   | 說明         | 認證 | 權限  |
| --------------------- | ------ | ------------ | ---- | ----- |
| `/admin/stocks`       | GET    | 取得股票列表 | ✅   | Admin |
| `/admin/stocks`       | POST   | 新增股票     | ✅   | Admin |
| `/admin/stocks/:id`   | GET    | 取得股票詳情 | ✅   | Admin |
| `/admin/stocks/:id`   | PUT    | 更新股票     | ✅   | Admin |
| `/admin/stocks/:id`   | DELETE | 刪除股票     | ✅   | Admin |
| `/admin/stocks/batch` | POST   | 批量新增股票 | ✅   | Admin |

詳細說明:

-   [應用配置 API](./config.md)
-   [股票管理 API](./stock-management.md)

## 認證

### 取得 Token

透過登入或註冊取得 JWT Token:

```bash
POST /api/auth/login
Content-Type: application/json

{
    "identifier": "user@example.com",
    "password": "password123"
}
```

回應:

```json
{
    "success": true,
    "data": {
        "user": {
            /* 使用者資訊 */
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
}
```

### 使用 Token

在 HTTP Header 中加入 Bearer Token:

```bash
GET /api/analysis/requests
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### SSE 認證

SSE 端點支援透過 Query Parameter 傳遞 Token:

```bash
GET /api/analysis/status-stream?requestId=xxx&token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 錯誤碼

| 狀態碼 | 說明                |
| ------ | ------------------- |
| 200    | 成功                |
| 201    | 建立成功            |
| 400    | 請求參數錯誤        |
| 401    | 未認證或 Token 無效 |
| 403    | 權限不足            |
| 404    | 資源不存在          |
| 500    | 伺服器錯誤          |

## CORS

伺服器支援 CORS,允許前端跨域請求。

## 速率限制

目前未實作速率限制,未來可能加入。

## 相關文檔

-   [認證 API](./authentication.md) - 認證端點詳細說明
-   [分析 API](./analysis.md) - 分析端點詳細說明
-   [股票搜尋 API](./stock-search.md) - 股票搜尋端點詳細說明
-   [配置 API](./config.md) - 配置端點詳細說明

## 版本歷史

| 版本 | 日期       | 說明                | 作者 |
| ---- | ---------- | ------------------- | ---- |
| 2.0  | 2025-12-09 | 新增 Admin API 端點 | -    |
| 1.0  | 2025-12-09 | 初始版本            | -    |

```

```
