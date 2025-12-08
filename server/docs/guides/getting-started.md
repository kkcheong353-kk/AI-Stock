# 快速開始

## 環境需求

-   **Node.js**: v18 或更高版本
-   **MongoDB**: v5.0 或更高版本
-   **npm**: v8 或更高版本

## 安裝步驟

### 1. Clone 專案

```bash
git clone https://github.com/your-repo/trading-agent.git
cd trading-agent/server
```

### 2. 安裝依賴

```bash
npm install
```

### 3. 配置環境變數

建立 `.env` 檔案:

```bash
# Server
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/trading-agent

# JWT
JWT_SECRET=your-secret-key-change-this
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=noreply@example.com

# Frontend
FRONTEND_URL=http://localhost:5173

# LLM (預設配置)
QUICK_LLM_PROVIDER=openai
QUICK_LLM_MODEL=gpt-4o-mini
DEEP_LLM_PROVIDER=openai
DEEP_LLM_MODEL=gpt-4o

# Alpha Vantage
ALPHA_VANTAGE_API_KEY=your-api-key

# Cache
CACHE_USE_PHASE_SEPARATION=true
```

### 4. 啟動 MongoDB

```bash
# Windows
mongod

# macOS/Linux
sudo systemctl start mongod
```

### 5. 啟動開發伺服器

```bash
npm run dev
```

伺服器將在 `http://localhost:3000` 啟動

## 驗證安裝

### 測試 API

```bash
curl http://localhost:3000/api/auth/login
```

應該回傳 400 錯誤 (因為沒有提供參數),表示 API 正常運作。

### 註冊測試帳號

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

## 常見問題

### MongoDB 連線失敗

確認 MongoDB 是否正在運行:

```bash
mongosh
```

### Port 已被佔用

修改 `.env` 中的 `PORT` 設定。

### Email 發送失敗

如果使用 Gmail,需要啟用「應用程式密碼」功能。

## 下一步

-   [新增分析類型](./adding-analysis.md)
-   [新增資料供應商](./adding-vendor.md)
-   [部署指南](./deployment.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
