# 本地 Docker 部署指南

## 概述

本文檔說明如何使用本地 Docker 建置並部署 Trading Agent 到 Google Cloud Run。相較於 Cloud Build，本地建置具有更快的速度（快 3 倍）且完全免費。

適用場景：

-   **開發階段快速迭代** - 建置時間僅需 47 秒
-   **成本敏感專案** - 避免 Cloud Build 費用
-   **本地測試驗證** - 在推送前本地驗證 Docker image

## 🎯 為什麼使用本地 Docker Build?

### 成本比較

| 方式     | Cloud Build                | 本地 Docker Build        |
| -------- | -------------------------- | ------------------------ |
| 建置費用 | $0.003/分鐘 (超過免費額度) | **免費** ✅              |
| 儲存費用 | $0.026/GB/月               | $0.026/GB/月             |
| 本地資源 | 不佔用                     | 佔用 CPU/記憶體          |
| 建置速度 | ~2 分 23 秒                | **~47 秒** ✅ (快 3 倍!) |

## 📋 前置需求

### 1. Docker Desktop

確保 Docker Desktop 已安裝並執行

### 2. Google Cloud SDK

已登入 Google Cloud:

```bash
gcloud auth login
gcloud config set project klab-475703
```

### 3. 配置 Docker 認證 (重要!)

```bash
gcloud auth configure-docker asia-east1-docker.pkg.dev
```

## 🔐 Docker 認證原理

### 配置檔案位置

執行 `gcloud auth configure-docker` 後,會修改:

-   **Windows**: `C:\Users\[您的使用者名稱]\.docker\config.json`
-   **Mac/Linux**: `~/.docker/config.json`

### 配置內容

```json
{
    "credHelpers": {
        "asia-east1-docker.pkg.dev": "gcloud"
    }
}
```

### 運作原理

1. Docker 看到 image 名稱包含 `asia-east1-docker.pkg.dev`
2. 查詢 `config.json`,發現需要用 `gcloud` 認證
3. 呼叫 `gcloud` 取得您的 Google Cloud 登入憑證
4. 使用憑證推送 image 到 Artifact Registry

**沒有這個配置,push 會失敗!**

## 📦 Image 名稱格式說明

### 完整格式

```
[REGION]-docker.pkg.dev/[PROJECT_ID]/[REPOSITORY]/[IMAGE_NAME]:[TAG]
```

### 您的專案範例

```
asia-east1-docker.pkg.dev/klab-475703/trading/analysis:local
^^^^^^^^^^^^^           ^^^^^^^^^^^^ ^^^^^^^ ^^^^^^^^ ^^^^^
區域 (固定)              專案ID(固定)  倉庫    映像名   標籤
```

### 可以修改的部分

-   ✅ **IMAGE_NAME**: `analysis` → 可改成 `server`, `app`, `backend` 等
-   ✅ **TAG**: `local`, `latest`, `v1.0.0`, `dev`, `prod` 等

### 不能修改的部分

-   ❌ **REGION**: `asia-east1` (您的 Artifact Registry 所在區域)
-   ❌ **PROJECT_ID**: `klab-475703` (您的 Google Cloud 專案 ID)
-   ❌ **REPOSITORY**: `trading` (您在 Artifact Registry 建立的倉庫名稱)

## 🚚 為什麼需要 docker push?

### 流程圖

```
本地電腦              Artifact Registry         Cloud Run
┌─────────┐          ┌──────────────┐          ┌──────────┐
│ docker  │  push    │  儲存 Image   │  部署時   │  運行    │
│ build   │ ──────>  │  (雲端儲存)   │  拉取    │  容器    │
└─────────┘          └──────────────┘  ──────> └──────────┘
```

### 三個步驟的作用

1. **`docker build`**:

    - 在本地建立 Docker image
    - Image **只存在於您的電腦**
    - Cloud Run **看不到**這個 image

2. **`docker push`**:

    - 上傳 image 到 Artifact Registry (雲端儲存)
    - Cloud Run **可以存取**這個 image
    - **這步驟是必須的!**

3. **`gcloud run deploy`**:
    - Cloud Run 從 Artifact Registry **下載** image
    - 在 Google 的伺服器上運行容器

### 類比說明

-   `docker build` = 在家裡做好一個蛋糕 🎂
-   `docker push` = 把蛋糕送到店裡 🚚
-   `gcloud run deploy` = 店裡開始賣蛋糕 🏪

**沒有 push,Cloud Run 就找不到 image!**

## 🚀 使用方式

### 方法 1: 一鍵部署 (推薦)

```bash
cd server
npm run deploy:local
```

這個指令會自動執行:

1. ✅ 建置 Docker image (`docker build`)
2. ✅ 推送到 Artifact Registry (`docker push`)
3. ✅ 部署到 Cloud Run (`gcloud run deploy`)

**注意**: 需要先執行 `npm run build:full` 建置專案!

### 方法 2: 分步執行 (可觀察每個步驟)

```bash
cd server

# 步驟 0: 建置專案 (必須先執行!)
npm run build:full

# 步驟 1: 建置 Docker image
npm run docker:build

# 步驟 2: 推送到 Artifact Registry
npm run docker:push

# 步驟 3: 部署到 Cloud Run
npm run docker:deploy
```

## ⏱️ 效能測試結果

### 實測數據

| 方式        | 耗時                | 速度       |
| ----------- | ------------------- | ---------- |
| 本地 Build  | **47 秒**           | ⚡ 快 3 倍 |
| Cloud Build | 143 秒 (2 分 23 秒) | 標準       |

### 為什麼本地更快?

1. ✅ **不需要上傳原始碼** - Cloud Build 需要先上傳 18.4 MB
2. ✅ **不需要等待排隊** - 立即開始建置
3. ✅ **本地有 Docker cache** - 很多 layer 可以重用
4. ✅ **直接推送 image** - 沒有 Cloud Build 的中間步驟

## 🔍 故障排除

### 問題 1: Docker 未執行

```
Error: Cannot connect to the Docker daemon
```

**解決方案**: 啟動 Docker Desktop

### 問題 2: 未授權推送到 Artifact Registry

```
Error: unauthorized: authentication required
```

**解決方案**:

```bash
gcloud auth configure-docker asia-east1-docker.pkg.dev
```

### 問題 3: Image 名稱格式錯誤

```
Error: invalid reference format
```

**解決方案**: 確認 image 名稱格式正確:

```
asia-east1-docker.pkg.dev/klab-475703/trading/analysis:TAG
```

### 問題 4: 本地建置太慢

```
建置超過 10 分鐘
```

**解決方案**:

-   改用 Cloud Build (`npm run deploy`)
-   或升級本地電腦硬體

## 💡 建議使用方式

### 開發階段

```bash
npm run deploy:local  # 快速,免費
```

### 生產部署

```bash
npm run deploy  # 穩定,可追蹤,自動化
```

### 成本敏感

-   完全使用本地 build
-   定期清理 Artifact Registry 舊版本

## 💰 成本節省

### 每日部署 3 次的情況

**Cloud Build**:

-   每次 143 秒 × 3 = 429 秒 ≈ 7 分鐘/天
-   一個月: 7 分鐘 × 30 天 = 210 分鐘
-   免費額度: 120 分鐘/天 × 30 天 = 3600 分鐘
-   **結論**: 在免費額度內 ✅

**本地 Build**:

-   完全免費 (只有 Artifact Registry 儲存費用)
-   更快速 (47 秒 vs 143 秒)
-   **推薦使用!** ⭐

## 相關文檔

-   [生產環境部署](./deployment.md) - Cloud Run 生產環境部署指南
-   [專案結構](./project-structure.md) - 專案目錄結構說明
-   [開發流程](./development-workflow.md) - 開發工作流程

## 版本歷史

| 版本 | 日期       | 說明               | 作者 |
| ---- | ---------- | ------------------ | ---- |
| 1.1  | 2025-12-09 | 更新為符合文檔規範 | -    |
| 1.0  | 2025-12-09 | 初始版本           | -    |
