# 使用者初始化腳本

此腳本用於初始化系統的預設使用者帳號。

## 預設帳號

腳本會建立以下兩個帳號：

### 管理員帳號

-   **使用者名稱**: `admin`
-   **Email**: `admin@tradingagent.com`
-   **密碼**: `Admin@123456`
-   **角色**: `admin`
-   **Email 驗證狀態**: 已驗證

### 普通使用者帳號

-   **使用者名稱**: `user`
-   **Email**: `user@tradingagent.com`
-   **密碼**: `User@123456`
-   **角色**: `user`
-   **Email 驗證狀態**: 已驗證

## 使用方式

在 `server` 目錄下執行：

```bash
npm run seed:users
```

或直接使用 ts-node：

```bash
npx ts-node -r tsconfig-paths/register scripts/seed-users.ts
```

## 注意事項

⚠️ **重要安全提醒**：

1. **立即修改密碼**: 首次登入後請立即修改預設密碼
2. **生產環境**: 請勿在生產環境使用這些預設密碼
3. **重複執行**: 如果帳號已存在，腳本會跳過建立，不會覆蓋現有資料
4. **資料庫連接**: 腳本會使用 `.env` 中的 `MONGODB_URI` 連接資料庫

## 自訂密碼

如果您想使用自訂密碼，可以直接修改 `scripts/seed-users.ts` 中的 `defaultUsers` 陣列。

## 故障排除

### 資料庫連接失敗

-   確認 MongoDB 服務正在運行
-   檢查 `.env` 檔案中的 `MONGODB_URI` 設定是否正確

### 帳號已存在錯誤

-   這是正常的，表示該帳號已經在資料庫中
-   如需重新建立，請先手動刪除資料庫中的對應使用者

### TypeScript 編譯錯誤

-   確認已安裝所有相依套件: `npm install`
-   確認 `tsconfig.json` 設定正確
