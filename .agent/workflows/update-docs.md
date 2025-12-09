---
description: 更新文檔的標準流程
---

# 文檔更新工作流程

## 概述

此 workflow 用於更新 Trading Agent 專案的文檔,確保文檔與程式碼保持同步。

---

## 步驟

// turbo-all

### 1. 識別需要更新的文檔

根據程式碼變更類型,識別需要更新的文檔:

-   **新增/修改 API** → `server/docs/api/`
-   **新增/修改資料模型** → `server/docs/architecture/data-models.md`
-   **新增/修改功能** → `server/docs/features/` 或 `client/docs/features/`
-   **新增/修改組件** → `client/docs/components/`
-   **新增/修改架構** → `server/docs/architecture/` 或 `client/docs/architecture/`

### 2. 更新文檔內容

-   更新文檔內容以反映程式碼變更
-   確保程式碼範例正確
-   更新相關說明和描述

### 3. 檢查交叉引用連結

-   檢查文檔中的內部連結是否有效
-   確保相關文檔之間的連結正確
-   新增必要的「相關文檔」連結

### 4. 檢查程式碼範例

-   確保程式碼範例可執行
-   確保程式碼範例符合當前實作
-   確保程式碼範例包含必要的註釋

### 5. 檢查格式

-   確保使用 kebab-case 命名
-   確保包含「概述」章節
-   確保包含「相關文檔」章節
-   確保使用繁體中文

### 6. 準備提交 (需使用者確認)

> [!CAUTION] > **禁止自動 Commit**: AI Agent **絕對不得**在未經使用者明確確認的情況下執行 `git commit`。
> 必須先詢問使用者並等待確認後才能執行。

**準備 commit message** (繁體中文):

```bash
docs: [文檔描述]

- [更新項目 1]
- [更新項目 2]
```

**詢問使用者**: "文檔更新完畢,是否要提交?"

-   ✅ 如果使用者確認,執行 `git add` 和 `git commit`
-   ❌ 如果使用者拒絕,說明原因並調整

---

## 文檔類型對應

### API 文檔

**位置**: `server/docs/api/`

**更新時機**:

-   新增 API 端點
-   修改 API 參數
-   修改 API 回應格式
-   修改 API 行為

**內容包含**:

-   端點路徑和方法
-   請求參數說明
-   請求範例
-   回應範例
-   錯誤碼說明

### 功能文檔

**位置**: `server/docs/features/` 或 `client/docs/features/`

**更新時機**:

-   新增功能
-   修改功能邏輯
-   新增配置選項

**內容包含**:

-   功能概述
-   使用方式
-   配置選項
-   程式碼範例
-   注意事項

### 架構文檔

**位置**: `server/docs/architecture/` 或 `client/docs/architecture/`

**更新時機**:

-   修改系統架構
-   新增核心模組
-   修改資料模型
-   修改工作流程

**內容包含**:

-   架構概述
-   核心組件說明
-   資料流圖表
-   技術決策說明

### 組件文檔

**位置**: `client/docs/components/`

**更新時機**:

-   新增組件
-   修改組件 Props/Emits
-   修改組件行為

**內容包含**:

-   組件用途
-   Props 說明
-   Emits 說明
-   使用範例

---

## 範例

### 更新 API 文檔

**情境**: 新增了 `GET /api/favorites` API

**步驟**:

1. ✅ 識別文檔: 需要更新 `server/docs/api/` 和 `server/docs/api/endpoints.md`

2. ✅ 建立新文檔: `server/docs/api/favorites.md`

```markdown
# 收藏 API

## GET /api/favorites

取得使用者的股票收藏列表

**認證**: 需要

**請求範例**:
\`\`\`bash
GET /api/favorites
Authorization: Bearer <token>
\`\`\`

**回應範例**:
\`\`\`json
{
"success": true,
"data": {
"favorites": ["AAPL", "GOOGL", "MSFT"]
}
}
\`\`\`
```

3. ✅ 更新端點總覽: `server/docs/api/endpoints.md`

```markdown
### 收藏 API (`/favorites`)

| 端點                 | 方法   | 說明         | 認證 |
| -------------------- | ------ | ------------ | ---- |
| `/favorites`         | GET    | 取得收藏列表 | ✅   |
| `/favorites`         | POST   | 新增收藏     | ✅   |
| `/favorites/:ticker` | DELETE | 刪除收藏     | ✅   |

詳細說明: [收藏 API](./favorites.md)
```

4. ✅ 檢查連結: 確保連結有效

5. ✅ 提交變更 (使用者確認後):

```bash
docs: 新增收藏 API 文檔

- 建立 favorites.md
- 更新 endpoints.md
```

---

## 文檔品質檢查清單

### 內容完整性

-   [ ] 包含「概述」章節
-   [ ] 包含主要內容章節
-   [ ] 包含「相關文檔」章節
-   [ ] 程式碼範例完整且正確

### 格式規範

-   [ ] 檔案名稱使用 kebab-case
-   [ ] 標題層級正確 (# → ## → ###)
-   [ ] 程式碼區塊包含語言標識
-   [ ] 使用繁體中文

### 連結有效性

-   [ ] 內部連結使用相對路徑
-   [ ] 程式碼連結使用絕對路徑
-   [ ] 所有連結都有效

### 程式碼範例

-   [ ] 程式碼範例可執行
-   [ ] 程式碼範例符合當前實作
-   [ ] 程式碼範例包含註釋

---

## 批次更新文檔

如果有多個文檔需要更新,可以批次處理:

```bash
docs: 更新分析相關文檔

- 更新 analysis-engine.md (新增步驟說明)
- 更新 workflow-system.md (更新流程圖)
- 更新 analysis.md API 文檔 (新增參數)
```

---

## 相關文檔

-   [文檔規範](../standards/documentation.md)
-   [一人開發規範](../standards/solo-dev.md)
-   [新增功能 Workflow](./add-feature.md)

## 版本歷史

| 版本 | 日期       | 說明                           | 作者 |
| ---- | ---------- | ------------------------------ | ---- |
| 1.2  | 2025-12-09 | 新增明確的禁止自動 commit 警告 | -    |
| 1.1  | 2025-12-09 | 新增使用者確認步驟             | -    |
| 1.0  | 2025-12-09 | 初始版本 (標記為 turbo-all)    | -    |
