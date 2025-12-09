# 生產環境部署指南

## 概述

本文檔說明如何將 Trading Agent 部署到 Google Cloud Run 生產環境。包含本地建置測試、Docker 容器化、以及 Cloud Run 部署的完整流程。

支援三種部署方式：

-   **Cloud Build 自動化部署** (推薦用於生產環境)
-   **本地 Docker 建置 + 手動部署** (適合開發測試)
-   **完全手動部署** (適合特殊需求)

## 本地建置與測試 (Local Build & Test)

### 1. 完整建置

```bash
cd server
npm run build:full
```

這個指令會:

1. 建置 Client (直接輸出到 `server/dist/public`)
2. 建置 Server TypeScript (`tsc && tsc-alias`)

### 2. 本地執行

#### 開發模式 (使用 .env)

```bash
npm run dev
```

#### 生產模式測試 (測試 build 後的程式碼)

```bash
# 方法 1: 使用 start 指令
npm start

# 方法 2: 使用 start:prod 指令 (設定 NODE_ENV=production)
npm run start:prod
```

**注意**:

-   確保已經執行過 `npm run build:full`
-   需要設定環境變數 (可以使用 `.env.prod` 或直接設定)
-   測試時確認 `dist/public/` 有前端檔案

測試:

-   Frontend: http://localhost:3000/
-   API: http://localhost:3000/api/analysis

## Docker 建置與測試 (Docker Build & Test)

### 1. 建置 Docker Image

```bash
# 在專案根目錄執行
docker build -t asia-east1-docker.pkg.dev/klab-475703/trading/analysis:test -f server/Dockerfile .
```

### 2. 本地執行 Docker Container

```bash
docker run -p 8080:8080 --env-file server/.env.prod asia-east1-docker.pkg.dev/klab-475703/trading/analysis:test
```

測試:

-   Frontend: http://localhost:8080/
-   API: http://localhost:8080/api/analysis

## Google Cloud Run 部署 (Cloud Run Deployment)

### 前置準備

1. 安裝 Google Cloud SDK
2. 登入 Google Cloud:
    ```bash
    gcloud auth login
    gcloud config set project klab-475703
    ```
3. 配置 Docker 認證 (本地 Docker build 需要):
    ```bash
    gcloud auth configure-docker asia-east1-docker.pkg.dev
    ```

### 方法 1: 使用 Cloud Build (推薦,自動化)

```bash
# 在專案根目錄執行
gcloud builds submit --config server/cloudbuild.yaml .
```

這個指令會自動:

-   建置 Docker image (使用 Git commit hash 作為 tag)
-   推送到 Artifact Registry
-   **自動部署到 Cloud Run**

### 方法 2: 手動建置和部署

```bash
# 1. 建置並推送到 Artifact Registry
docker build -t asia-east1-docker.pkg.dev/klab-475703/trading/analysis:v1 -f server/Dockerfile .
docker push asia-east1-docker.pkg.dev/klab-475703/trading/analysis:v1

# 2. 部署到 Cloud Run
gcloud run deploy trading-analysis \
  --image asia-east1-docker.pkg.dev/klab-475703/trading/analysis:v1 \
  --platform managed \
  --region asia-east1 \
  --allow-unauthenticated \
  --port 8080 \
  --memory 2Gi \
  --cpu 2 \
  --timeout 300 \
  --set-env-vars NODE_ENV=production
```

### 方法 3: 使用 gcloud builds submit (簡單快速)

gcloud run services update trading-analysis \
 --set-env-vars MONGODB_URI=your_mongodb_uri \
 --set-env-vars GOOGLE_API_KEY=your_api_key \
 --set-env-vars ALPHA_VANTAGE_API_KEY=your_alpha_key

````

或使用 Secret Manager:

```bash
# 建立 secret
echo -n "your_mongodb_uri" | gcloud secrets create mongodb-uri --data-file=-

# 授權 Cloud Run 存取 secret
gcloud run services update trading-analysis \
  --set-secrets MONGODB_URI=mongodb-uri:latest
````

## 成本說明 (Cost Considerations)

### Cloud Build 計費

-   **免費額度**: 每天前 120 分鐘建置時間免費
-   **超過額度**: 約 $0.003/分鐘 (n1-standard-1 機器)
-   **建議**: 開發階段使用本地建置節省成本,生產環境使用 Cloud Build 自動化

### Artifact Registry 儲存

-   **費用**: 約 $0.026/GB/月
-   **建議**: 定期清理舊的 image 版本

## 架構說明 (Architecture)

### 路由結構

-   `/api/*` - API 端點 (Express routes)

```typescript
app.get("*", (req, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
});
```

### 問題: API 404

確認 API 路由使用 `/api` prefix:

-   ✅ `http://localhost:3000/api/analysis`
-   ❌ `http://localhost:3000/analysis`

### 問題: Docker 建置失敗

檢查:

1. Dockerfile 路徑是否正確 (`-f server/Dockerfile`)
2. 建置 context 是否在專案根目錄 (`.`)
3. `client/` 和 `server/` 目錄是否存在

### 問題: Cloud Run 部署後無法連線

檢查:

1. PORT 環境變數 (Cloud Run 會自動設定,通常是 8080)
2. MongoDB URI 是否可從 Cloud Run 存取
3. 防火牆規則是否允許 Cloud Run IP

## 效能優化建議 (Performance Tips)

1. **使用 Cloud CDN** - 加速靜態資源載入
2. **啟用 Gzip** - 壓縮 API 回應
3. **設定快取標頭** - 為靜態資源設定適當的 Cache-Control
4. **使用 Cloud SQL Proxy** - 如果使用 Cloud SQL
5. **監控與日誌** - 使用 Cloud Logging 和 Cloud Monitoring

## 相關文檔

-   [本地 Docker 部署](./deployment-local.md) - 本地 Docker 建置與部署指南
-   [專案結構](./project-structure.md) - 專案目錄結構說明
-   [開發流程](./development-workflow.md) - 開發工作流程

## 版本歷史

| 版本 | 日期       | 說明               | 作者 |
| ---- | ---------- | ------------------ | ---- |
| 1.1  | 2025-12-09 | 更新為符合文檔規範 | -    |
| 1.0  | 2025-12-09 | 初始版本           | -    |
