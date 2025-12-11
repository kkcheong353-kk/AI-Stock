---
description: 新增 Google Cloud Run 部署腳本和配置
---

# 新增部署腳本 (Add Deployment Script)

## 概述

設置 Google Cloud Run 部署流程，包括本地部署和 Cloud Build 部署。

---

## 📋 執行步驟

### 0. 收集配置參數

#### 0.1: Google Cloud Account

**詢問**：「請提供你的 Google Cloud 帳號（email）」

**查看現有帳號**：`gcloud auth list`

**如果沒有登入**：`gcloud auth login`

**範例**：`your-email@gmail.com`

---

#### 0.2: Google Cloud Project ID

**詢問**：「請提供你的 Google Cloud 專案 ID」

**查看現有專案**：`gcloud projects list`

**如果沒有專案**：前往 [Google Cloud Console](https://console.cloud.google.com/) 建立

**範例**：`my-project-123456`

---

#### 0.3: Docker Image Name

**詢問**：「請提供完整的 Docker image 路徑」

**格式**：`[REGION]-docker.pkg.dev/[PROJECT_ID]/[REPOSITORY]/[IMAGE_NAME]`

**查看現有 repository**：`gcloud artifacts repositories list`

**如果沒有 Artifact Registry**：

```powershell
# 啟用 API
gcloud services enable artifactregistry.googleapis.com

# 建立 repository
gcloud artifacts repositories create [REPO_NAME] \
  --repository-format=docker \
  --location=asia-east1

# 配置 Docker 認證
gcloud auth configure-docker asia-east1-docker.pkg.dev
```

**範例**：`asia-east1-docker.pkg.dev/my-project-123456/my-repo/my-app`

---

#### 0.4: Cloud Run Service Name

**詢問**：「請提供 Cloud Run 服務名稱」

**命名規則**：小寫字母、數字、連字號（-），以字母開頭，1-63 字元

**範例**：`my-service`、`trading-analysis`

---

#### 0.5: Deployment Region

**詢問**：「請提供部署區域（預設：asia-east1）」

**常用區域**：

-   `asia-east1` - 台灣
-   `asia-northeast1` - 日本
-   `us-central1` - 美國

**查看所有區域**：`gcloud run regions list`

**預設值**：`asia-east1`

---

#### 0.6: Port

**詢問**：「請提供應用程式端口（預設：8080）」

**說明**：Cloud Run 會自動設定 `PORT` 環境變數

**預設值**：`8080`

---

#### 0.7: Memory

**詢問**：「請提供記憶體限制（預設：512Mi）」

**可用選項**：`128Mi`、`256Mi`、`512Mi`、`1Gi`、`2Gi`、`4Gi`、`8Gi`

**預設值**：`512Mi`

---

#### 0.8: CPU

**詢問**：「請提供 CPU 數量（預設：1）」

**可用選項**：`1`、`2`、`4`、`8`

**預設值**：`1`

---

### 1. 建立 Dockerfile

在 `deployment/Dockerfile` 中建立：

**Node.js + TypeScript（標準）**：

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY dist ./dist
EXPOSE 8080
CMD ["node", "dist/server.js"]
```

**Node.js + Playwright**：

```dockerfile
FROM mcr.microsoft.com/playwright:v1.57.0-jammy
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY dist ./dist
EXPOSE 8080
CMD ["node", "dist/server.js"]
```

> [!IMPORTANT]
> 部署前需執行 `npm run build:full` 建置前後端。

---

### 2. 建立 deploy-local.ps1

在 `deployment/deploy-local.ps1` 中建立本地部署腳本。

**功能**：

1. 檢查並自動啟動 Docker Desktop
2. Build Docker image（使用時間戳 tag）
3. Push 到 Artifact Registry
4. Deploy 到 Cloud Run
5. 清理本地 image

**腳本範本**（替換 `[參數]` 為實際值）：

```powershell
# Check Docker Desktop
Write-Host "Checking Docker Desktop..." -ForegroundColor Cyan
docker ps > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "Starting Docker Desktop..." -ForegroundColor Yellow
    Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    Start-Sleep -Seconds 30
}

# Build and Deploy
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$imageName = "[IMAGE_NAME]:$timestamp"

Write-Host "Building Docker image..." -ForegroundColor Green
docker build -t $imageName -f deployment/Dockerfile .

Write-Host "Pushing to Artifact Registry..." -ForegroundColor Green
docker push $imageName

Write-Host "Deploying to Cloud Run..." -ForegroundColor Green
gcloud run deploy [SERVICE_NAME] `
    --image $imageName `
    --region [REGION] `
    --platform managed `
    --port [PORT] `
    --memory [MEMORY] `
    --cpu [CPU] `
    --timeout 300

Write-Host "Cleaning up..." -ForegroundColor Green
docker rmi $imageName

Write-Host "[SUCCESS] Deployment completed!" -ForegroundColor Green
```

---

### 3. 建立 cloudbuild.yaml

在 `deployment/cloudbuild.yaml` 中建立 Cloud Build 配置。

**功能**：在 Google Cloud 上自動 build、push、deploy（使用 `$BUILD_ID` tag）

**配置範本**（替換 `[參數]` 為實際值）：

```yaml
steps:
    # Build Docker image
    - name: "gcr.io/cloud-builders/docker"
      args:
          - "build"
          - "-t"
          - "[IMAGE_NAME]:$BUILD_ID"
          - "-f"
          - "deployment/Dockerfile"
          - "."

    # Push to Artifact Registry
    - name: "gcr.io/cloud-builders/docker"
      args:
          - "push"
          - "[IMAGE_NAME]:$BUILD_ID"

    # Deploy to Cloud Run
    - name: "gcr.io/google.com/cloudsdktool/cloud-sdk"
      entrypoint: gcloud
      args:
          - "run"
          - "deploy"
          - "[SERVICE_NAME]"
          - "--image"
          - "[IMAGE_NAME]:$BUILD_ID"
          - "--region"
          - "[REGION]"
          - "--platform"
          - "managed"
          - "--port"
          - "[PORT]"
          - "--memory"
          - "[MEMORY]"
          - "--cpu"
          - "[CPU]"
          - "--timeout"
          - "300"

images:
    - "[IMAGE_NAME]:$BUILD_ID"

timeout: 1200s
```

---

### 4. 建立 .dockerignore

在 `deployment/.dockerignore` 中排除不需要的檔案：

```
node_modules
.env
.env.*
!.env.example
logs
backups
*.log
.git
.gitignore
README.md
scripts
tsconfig.json
src
```

**用途**：減少 Docker image 大小，加快 build 速度

---

### 5. 新增 package.json scripts

在 `package.json` 中新增：

```json
{
    "scripts": {
        "deploy:config": "gcloud config set account [ACCOUNT] && gcloud config set project [PROJECT_ID] && gcloud auth configure-docker [REGION]-docker.pkg.dev",
        "deploy": "gcloud builds submit --config deployment/cloudbuild.yaml .",
        "deploy:local": "powershell -ExecutionPolicy Bypass -File ./deployment/deploy-local.ps1",
        "deploy:build": "npm run build:full && npm run deploy",
        "deploy:build:local": "npm run build:full && npm run deploy:local"
    }
}
```

**Scripts 說明**：

-   `deploy:config` - 設置 gcloud 配置
-   `deploy` - Cloud Build 部署
-   `deploy:local` - 本地 Docker 部署
-   `deploy:build` - 先 build 再 Cloud Build 部署
-   `deploy:build:local` - 先 build 再本地部署

---

### 6. 設置 gcloud 配置

執行：

```powershell
npm run deploy:config
```

---

### 7. 測試部署

```powershell
# Cloud Build 部署（推薦）
npm run deploy:build

# 本地 Docker 部署
npm run deploy:build:local
```

---

## ✅ 檢查清單

-   [ ] `deployment/Dockerfile` 已建立
-   [ ] `deployment/deploy-local.ps1` 已建立
-   [ ] `deployment/cloudbuild.yaml` 已建立
-   [ ] `deployment/.dockerignore` 已建立
-   [ ] `package.json` 已新增 scripts
-   [ ] 執行 `npm run deploy:config`
-   [ ] 測試部署成功

---

## 📝 注意事項

-   **建置順序**：必須先執行 `npm run build:full`
-   **首次部署**：需先建立 Artifact Registry repository
-   **權限**：需要 Cloud Run Admin、Artifact Registry Writer
-   **成本**：Cloud Build 每天前 120 分鐘免費
-   **Docker Desktop**：本地部署需要 Docker Desktop 運行

---

## 📚 相關文檔

-   [新增生產建置腳本](./add-production-build.md)
-   [設置後端專案](./setup-server.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.1  | 2025-12-11 | 精簡內容 | -    |
| 1.0  | 2025-12-11 | 初始版本 | -    |
