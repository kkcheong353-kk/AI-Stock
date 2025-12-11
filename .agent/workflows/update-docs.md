---
description: 更新文檔的標準流程
---

# 更新文檔工作流程

## 概述

此 workflow 用於更新專案的文檔，確保文檔與程式碼保持同步。

---

## 步驟

### 1. 確認需要更新的文檔

確認哪些文檔需要更新:

-   程式碼變更相關的文檔
-   過時的說明或範例
-   新增的功能文檔

### 2. 更新文檔內容

根據文檔類型進行更新:

#### API 文檔

-   更新端點說明
-   更新請求/回應格式
-   更新範例程式碼

#### 架構文檔

-   更新架構圖
-   更新組件說明
-   更新資料流程

#### 功能文檔

-   更新功能說明
-   更新使用方式
-   更新配置選項

#### 開發指南

-   更新步驟說明
-   更新程式碼範例
-   更新常見問題

### 3. 檢查文檔品質

-   [ ] 內容與程式碼一致
-   [ ] 程式碼範例可執行
-   [ ] 連結有效
-   [ ] 格式正確
-   [ ] 無錯別字
-   [ ] 版本歷史已更新

### 4. 更新版本歷史

在文檔末尾的版本歷史表格中新增記錄:

```markdown
| 版本 | 日期       | 說明          | 作者 |
| ---- | ---------- | ------------- | ---- |
| 1.1  | 2025-12-10 | 更新 API 範例 | -    |
| 1.0  | 2025-12-09 | 初始版本      | -    |
```

### 5. 檢查變更

**暫停讓使用者檢查**:

-   查看修改的文檔
-   確認內容正確
-   檢查格式

> [!CAUTION] > **禁止自動 Commit**: AI Agent **絕對不得**在未經使用者明確確認的情況下執行 `git commit`。

### 6. 準備提交 (需使用者確認)

**準備 commit message** (繁體中文):

```bash
docs: [文檔更新描述]

- [更新項目 1]
- [更新項目 2]
```

**詢問使用者**: "變更檢查完畢，是否要提交?"

---

## 文檔類型對照表

> [!NOTE]
> 文檔路徑根據專案類型而異：
>
> -   **傳統專案**: `server/docs/` 或 `client/docs/`
> -   **Monorepo 專案**: `packages/<package-name>/docs/` 或根目錄 `docs/`

### 傳統專案

| 變更類型     | 需要更新的文檔                                             |
| ------------ | ---------------------------------------------------------- |
| 新增 API     | `server/docs/api/[相關檔案].md`                            |
| 修改 API     | `server/docs/api/[相關檔案].md`                            |
| 新增資料模型 | `server/docs/architecture/data-models.md`                  |
| 新增前端組件 | `client/docs/components/[組件名稱].md`                     |
| 修改架構     | `server/docs/architecture/` 或 `client/docs/architecture/` |
| 新增功能     | `server/docs/features/` 或 `client/docs/features/`         |
| 修改開發流程 | `docs/development-workflow.md`                             |
| 修改部署方式 | `docs/deployment.md`                                       |

### Monorepo 專案（前端多版本管理）

| 變更類型     | 需要更新的文檔                                                     |
| ------------ | ------------------------------------------------------------------ |
| 新增 API     | 獨立 `server/` 專案的 `docs/api/`（後端不在 monorepo 中）          |
| 修改 API     | 獨立 `server/` 專案的 `docs/api/`（後端不在 monorepo 中）          |
| 新增資料模型 | `packages/shared/docs/architecture/`（前端類型定義）               |
| 新增前端組件 | `packages/app/docs/components/` 或 `packages/web/docs/components/` |
| 新增共用組件 | `packages/shared/docs/components/`                                 |
| 修改架構     | 對應 package 的 `docs/architecture/`                               |
| 新增功能     | 對應 package 的 `docs/features/` 或根目錄 `docs/features/`         |
| 修改開發流程 | 根目錄 `docs/development-workflow.md`                              |
| 修改部署方式 | 根目錄 `docs/deployment.md`                                        |

---

## 範例

### 更新 API 文檔

**變更**: 新增了 `GET /api/users/:id` 端點

**更新步驟**:

1. ✅ 確認需要更新 `server/docs/api/users.md`
2. ✅ 更新文檔內容
    - 新增端點說明
    - 新增請求參數說明
    - 新增回應範例
3. ✅ 檢查文檔品質
    - 測試範例程式碼
    - 檢查連結
4. ✅ 更新版本歷史
5. ✅ 檢查變更並提交

    ```bash
    docs: 更新使用者 API 文檔

    - 新增 GET /api/users/:id 端點說明
    - 新增請求參數和回應範例
    - 更新版本歷史
    ```

---

## 注意事項

-   文檔應與程式碼同步更新
-   程式碼範例應可執行
-   連結應保持有效
-   **版本歷史為必填項目**
-   **Commit message 使用繁體中文撰寫**

---

## 相關文檔

-   [文檔規範](../standards/core/documentation.md)
-   [新增功能 Workflow](./add-feature.md)
-   [Commit 規範](../standards/core/commit-guidelines.md)

## 版本歷史

| 版本 | 日期       | 說明               | 作者 |
| ---- | ---------- | ------------------ | ---- |
| 1.0  | 2025-12-10 | 初始版本（通用化） | -    |
