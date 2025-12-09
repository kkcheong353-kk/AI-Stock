---
description: 新增功能的標準流程
---

# 新增功能工作流程

## 概述

此 workflow 用於新增新功能到 Trading Agent 專案,確保功能完整且文檔同步更新。

---

## 步驟

### 1. 記錄需求

在 `task.md` 中記錄功能需求:

```markdown
## 進行中

-   [/] 新增 [功能名稱]
    -   [ ] 設計資料模型
    -   [ ] 實作後端 API
    -   [ ] 實作前端組件
    -   [ ] 測試功能
    -   [ ] 更新文檔
```

### 2. 設計資料模型 (如果需要)

如果功能需要新的資料模型:

-   在 `server/src/models/` 建立新的 Model
-   定義 Schema 和索引
-   更新 `server/docs/architecture/data-models.md`

### 3. 實作後端 API (如果需要)

如果功能需要後端 API:

-   在 `server/src/controllers/` 建立 Controller
-   在 `server/src/routes/` 建立 Route
-   實作業務邏輯
-   新增錯誤處理

### 4. 實作前端組件 (如果需要)

如果功能需要前端 UI:

-   在 `client/src/components/` 建立組件
-   在 `client/src/stores/` 建立或更新 Store (如果需要)
-   實作 UI 邏輯
-   整合 API 呼叫

### 5. 測試功能

-   手動測試功能是否正常運作
-   測試錯誤處理
-   測試邊界情況

### 6. 更新文檔

根據功能類型更新對應文檔 (見下方檢查清單)

### 7. 檢查變更

**暫停讓使用者檢查**:

-   查看修改的檔案
-   確認程式碼正確
-   測試功能運作

> [!CAUTION] > **禁止自動 Commit**: AI Agent **絕對不得**在未經使用者明確確認的情況下執行 `git commit`。
> 必須先詢問使用者並等待確認後才能執行。

### 8. 準備提交 (需使用者確認)

**準備 commit message** (繁體中文):

```bash
feat: [功能描述]

- [變更項目 1]
- [變更項目 2]
```

**詢問使用者**: "變更檢查完畢,是否要提交?"

-   ✅ 如果使用者確認,執行 `git add` 和 `git commit`
-   ❌ 如果使用者拒絕,說明原因並調整

---

## 文檔更新檢查清單

### 如果新增後端 API

-   [ ] 更新 `server/docs/api/[相關檔案].md`
-   [ ] 如果是新的 API 類別,建立新的 API 文檔檔案
-   [ ] 更新 `server/docs/api/endpoints.md` (端點總覽)

### 如果新增資料模型

-   [ ] 更新 `server/docs/architecture/data-models.md`
-   [ ] 說明新模型的用途、Schema 和索引

### 如果新增前端組件

-   [ ] 更新 `client/docs/components/[相關檔案].md`
-   [ ] 說明組件的用途、Props 和 Emits

### 如果新增重要功能

-   [ ] 在 `server/docs/features/` 或 `client/docs/features/` 建立新的功能文檔
-   [ ] 更新 `server/docs/README.md` 或 `client/docs/README.md` 的導航

### 如果新增 Store

-   [ ] 更新 `client/docs/architecture/state-management.md`

---

## 範例

### 新增股票收藏功能

**需求**: 使用者可以收藏股票,方便快速查看

**實作步驟**:

1. ✅ 記錄需求到 task.md
2. ✅ 設計資料模型
    - 在 User Model 新增 `favorites: string[]` 欄位
3. ✅ 實作後端 API
    - `GET /api/favorites` - 取得收藏列表
    - `POST /api/favorites` - 新增收藏
    - `DELETE /api/favorites/:ticker` - 刪除收藏
4. ✅ 實作前端組件
    - `FavoriteButton.vue` - 收藏按鈕組件
    - 更新 `authStore` 管理收藏狀態
5. ✅ 測試功能
6. ✅ 更新文檔
    - 更新 `server/docs/architecture/data-models.md` (User Model)
    - 建立 `server/docs/api/favorites.md`
    - 更新 `server/docs/api/endpoints.md`
    - 建立 `client/docs/components/favorite-button.md`
7. ✅ 檢查變更
    - 查看修改的檔案
    - 測試功能運作
8. ✅ 提交變更 (使用者確認後)

    ```bash
    feat: 新增股票收藏功能

    - User Model 新增 favorites 欄位
    - 實作收藏 API (GET/POST/DELETE)
    - 新增 FavoriteButton 組件
    - 更新相關文檔
    ```

---

## 注意事項

-   確保程式碼符合編碼規範 (TypeScript、Vue 3 Composition API)
-   註釋使用繁體中文
-   測試功能完整性
-   文檔與程式碼保持同步
-   **Commit message 使用繁體中文撰寫**

---

## 相關文檔

-   [一人開發規範](../standards/solo-dev.md)
-   [文檔規範](../standards/documentation.md)
-   [修復錯誤 Workflow](./fix-bug.md)

## 版本歷史

| 版本 | 日期       | 說明                                 | 作者 |
| ---- | ---------- | ------------------------------------ | ---- |
| 1.2  | 2025-12-09 | 新增明確的禁止自動 commit 警告       | -    |
| 1.1  | 2025-12-09 | 新增檢查變更步驟,commit 需使用者確認 | -    |
| 1.0  | 2025-12-09 | 初始版本                             | -    |
