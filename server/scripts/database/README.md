# 資料庫操作腳本

## 概述

本目錄包含資料庫相關的操作腳本,包括備份、還原和種子資料初始化。

## 腳本清單

### 備份與還原

| 腳本            | 說明                | 執行指令             |
| --------------- | ------------------- | -------------------- |
| `backup-db.ts`  | 備份 MongoDB 資料庫 | `npm run backup:db`  |
| `restore-db.ts` | 還原 MongoDB 資料庫 | `npm run restore:db` |

### 種子資料

| 腳本             | 說明             | 執行指令              |
| ---------------- | ---------------- | --------------------- |
| `seed-users.ts`  | 初始化使用者資料 | `npm run seed:users`  |
| `seed-stocks.ts` | 初始化股票資料   | `npm run seed:stocks` |

---

## 使用者初始化 (seed-users.ts)

### 預設帳號

腳本會建立以下兩個帳號:

**管理員帳號**

-   使用者名稱: `admin`
-   Email: `admin@tradingagent.com`
-   密碼: `Admin@123456`
-   角色: `admin`
-   Email 驗證狀態: 已驗證

**普通使用者帳號**

-   使用者名稱: `user`
-   Email: `user@tradingagent.com`
-   密碼: `User@123456`
-   角色: `user`
-   Email 驗證狀態: 已驗證

### 使用方式

```bash
# 使用 npm script
npm run seed:users

# 或直接使用 ts-node
npx ts-node -r tsconfig-paths/register scripts/database/seed-users.ts
```

> [!WARNING] > **重要安全提醒**
>
> 1. 首次登入後請立即修改預設密碼
> 2. 請勿在生產環境使用這些預設密碼
> 3. 重複執行時,如果帳號已存在會跳過建立

---

## 資料庫備份 (backup-db.ts)

### 功能特色

-   使用 MongoDB 官方工具 `mongodump` 進行備份
-   自動壓縮為 ZIP 檔案
-   按年份/月份組織備份檔案
-   自動清理暫存目錄
-   顯示備份進度和檔案大小

### 使用方式

```bash
# 開發環境 (預設)
npm run backup:db

# 生產環境
npm run backup:db:prod
```

> [!WARNING]
> 生產環境備份會使用 `.env.prod` 中的設定,並將備份儲存在 `backups-prod/` 目錄。

### 備份檔案位置

-   **開發環境**: `backups/dev/年份/月份/yyyyMMdd_HHmmss_sss.zip`
-   **生產環境**: `backups/prod/年份/月份/yyyyMMdd_HHmmss_sss.zip`

範例: `backups/dev/2025/01/20250129_214530_123.zip`

---

## 資料庫還原 (restore-db.ts)

### 功能特色

-   支援指定備份檔案或自動選擇最新備份
-   還原前會要求使用者確認
-   使用 MongoDB 官方工具 `mongorestore` 進行還原
-   自動清理暫存目錄
-   顯示還原進度

### 使用方式

```bash
# 開發環境 (使用最新備份)
npm run restore:db

# 開發環境 (指定備份檔案)
npm run restore:db -- --file=backups/dev/2025/01/20250129_214530_123.zip

# 生產環境 (使用最新備份)
npm run restore:db:prod

# 生產環境 (指定備份檔案)
npm run restore:db:prod -- --file=backups/prod/2025/01/20250129_214530_123.zip
```

> [!CAUTION] > **生產環境還原需要輸入完整確認詞**
>
> 為了防止誤操作,還原生產環境時需要輸入 `RESTORE PRODUCTION` (而非 `yes`) 來確認。

### 注意事項

⚠️ **重要警告**:

1. **資料覆蓋**: 還原操作會使用 `--drop` 參數,將完全覆蓋現有資料庫
2. **確認提示**: 執行前會要求輸入 `yes` 確認
3. **備份建議**: 在還原前建議先備份當前資料庫

---

## 系統需求

-   MongoDB Database Tools (包含 `mongodump` 和 `mongorestore`)
-   MongoDB 服務正在運行
-   `.env` 中設定正確的 `MONGODB_URI`

### 安裝 MongoDB Database Tools

如果出現 `mongodump` 或 `mongorestore` 找不到的錯誤:

1. 下載並安裝 [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools)
2. 確認工具已加入系統 PATH 環境變數
3. 重新開啟終端機

---

## 故障排除

### 資料庫連接失敗

-   確認 MongoDB 服務正在運行
-   檢查 `.env` 檔案中的 `MONGODB_URI` 設定是否正確

### 帳號已存在錯誤

-   這是正常的,表示該帳號已經在資料庫中
-   如需重新建立,請先手動刪除資料庫中的對應使用者

### 權限問題

-   確認對 `backups/` 和 `temp/` 目錄有讀寫權限
-   Windows 系統可能需要以管理員身份執行

### 磁碟空間不足

-   檢查磁碟空間是否足夠
-   定期清理舊備份檔案

### TypeScript 編譯錯誤

-   確認已安裝所有相依套件: `npm install`
-   確認 `tsconfig.json` 設定正確

---

## 相關文檔

-   [專案結構](../../docs/project-structure.md)
-   [開發指南](../../docs/guides/getting-started.md)

## 版本歷史

| 版本 | 日期       | 說明                         | 作者 |
| ---- | ---------- | ---------------------------- | ---- |
| 1.1  | 2025-12-10 | 新增詳細的使用說明和故障排除 | -    |
| 1.0  | 2025-12-10 | 初始版本,重組 scripts 目錄   | -    |
