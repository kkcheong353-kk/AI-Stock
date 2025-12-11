# 開發者指南：全域 .agent 模板使用手冊

## 📋 模板用途

本全域 `.agent` 模板提供了一套標準化的開發規範和工作流程，用於：

-   **統一開發規範**：確保所有專案遵循相同的編碼標準、文檔格式和 Git 提交規範
-   **提升 AI 協作效率**：為 AI Agent 提供清晰的行為指引，減少溝通成本
-   **加速專案啟動**：新專案可以直接複製模板，立即獲得完整的開發規範
-   **知識沉澱**：將最佳實踐和經驗固化為可重用的規範文件

---

## 如何使用

### 1. 複製模板到新專案

```powershell
# 方式 1：複製整個模板
Copy-Item -Path "C:\Dev\Templates\.agent-global" -Destination ".agent" -Recurse

# 方式 2：只複製需要的部分
Copy-Item -Path "C:\Dev\Templates\.agent-global\standards\core" -Destination ".agent\standards\core" -Recurse
Copy-Item -Path "C:\Dev\Templates\.agent-global\workflows" -Destination ".agent\workflows" -Recurse
```

### 2. 客製化專案規範

複製模板後，根據專案需求調整：

```
MyProject/
└── .agent/
    ├── standards/           # 從全域模板複製的通用規範
    │   ├── core/
    │   ├── api/
    │   ├── backend/
    │   └── frontend/
    │
    ├── workflows/           # 從全域模板複製的通用流程
    │
    └── instructions/        # ⭐ 專案特定指示（新建）
        ├── architecture.md  # 專案架構說明
        ├── setup.md         # 專案設定指南
        └── deployment.md    # 部署流程
```

### 3. 覆蓋全域規範（如需要）

如果專案需要不同的規範：

1. 在 `.agent/instructions/` 中建立同名檔案
2. 在檔案開頭說明：「此規範覆蓋全域規範」
3. AI Agent 會優先使用專案特定的規範

---

## 📁 目錄結構

> 💡 **詳細的目錄結構和檔案說明請參考 [README.md](./README.md)**

簡要說明：

-   **README.md** - 給 AI Agent 看的模板結構說明
-   **DEVELOPER_GUIDE.md** - 本文件，給開發者看的使用手冊
-   **standards/** - 技術規範（19 個文件）
    -   `core/` - 核心規範（5 個）
    -   `api/` - API 規範（2 個）
    -   `backend/` - 後端規範（4 個）
    -   `frontend/` - 前端規範（8 個）
-   **workflows/** - 工作流程（19 個）
-   **templates/** - 程式碼範本（Components, Composables, Server, Stores, Types）

---

## 如何與 AI Agent 協作

### AI Agent 的能力

AI Agent 可以幫助您：

-   ✅ 新增功能（前後端）
-   ✅ 修復錯誤
-   ✅ 重構程式碼
-   ✅ 撰寫和更新文檔
-   ✅ 建立測試腳本
-   ✅ 研究技術方案

AI Agent **不能**：

-   ❌ 直接執行程式（需要您確認）
-   ❌ 自動提交 Git（需要您確認）
-   ❌ 做出重大架構決策（需要您參與討論）

### AI Agent 如何讀取規範

#### 讀取順序

```
啟動 AI Agent
    ↓
讀取 MEMORY[user_global]（全域規範索引）
    ↓
看到：「詳細規範請參考 .agent/standards/...」
    ↓
自動查找並讀取相關規範文件
    ↓
遵循規範執行任務
```

#### 實際運作範例

**情境 1：需要 Commit 規範**

```
AI: 讀取 MEMORY[user_global]
AI: 看到引用 .agent/standards/core/commit-guidelines.md
AI: 自動讀取該文件
AI: 按照規範生成 commit（Type 英文 + 描述繁中）
```

**情境 2：需要錯誤處理規範**

```
AI: 讀取 MEMORY[user_global]
AI: 看到引用 .agent/standards/backend/error-handling.md
AI: 自動讀取該文件
AI: 按照規範實作（統一回應格式 + 自訂錯誤類別）
```

**情境 3：使用工作流程**

```
User: /add-feature 新增使用者收藏功能
AI: 讀取 .agent/workflows/add-feature.md
AI: 按照流程執行（記錄需求 → 設計 → 實作 → 測試 → 文檔）
```

#### MEMORY[user_global] 的角色

`MEMORY[user_global]` 是一個**簡潔的索引**，作用是：

1. **路標功能**：告訴 AI Agent 詳細規範在 `.agent/` 目錄
2. **快速參考**：提供核心原則（語言、技術棧、協作規範）
3. **規範索引**：列出所有規範文件的路徑

**優點**：

-   ✅ 保持簡潔，易於維護
-   ✅ 按需載入，只在需要時讀取特定規範
-   ✅ 自動同步，更新模板後所有專案自動使用新規範
-   ✅ 避免重複，不需要在多處維護相同內容

### 提出有效的請求

#### ✅ 好的請求範例

**1. 明確且具體**

```
新增使用者收藏功能，包含：
- 後端 API (GET/POST/DELETE)
- 前端 UI (收藏按鈕)
- 資料模型更新
```

**2. 使用 @ 引用檔案**

```
修改 @[server/src/models/User.ts] 新增 favorites 欄位
```

**3. 使用工作流程**

```
/add-feature 新增使用者收藏功能
/fix-bug SSE 連線斷線問題
/update-docs 更新 API 文檔
```

#### ❌ 不好的請求範例

```
做一些改進          # 太模糊
優化效能            # 沒說明哪個部分
重構整個專案        # 範圍太大
```

### 可用的工作流程

| 指令                     | 用途               | 使用時機                        |
| ------------------------ | ------------------ | ------------------------------- |
| `/add-feature`           | 新增功能           | 需要新增完整功能時              |
| `/fix-bug`               | 修復錯誤           | 發現錯誤需要修復時              |
| `/update-docs`           | 更新文檔           | 程式碼變更後需要更新文檔時      |
| `/research`              | 研究分析           | 需要調查技術方案或比較選項時    |
| `/improve-feature`       | 改善功能           | 需要優化現有功能時              |
| `/create-script`         | 建立腳本           | 需要建立測試或工具腳本時        |
| `/setup-new-project`     | 設置新專案         | 初始化新專案的基本結構時        |
| `/setup-client`          | 設置前端專案       | 建立 Vue 3 前端專案時           |
| `/setup-server`          | 設置後端專案       | 建立 Node.js 後端專案時         |
| `/setup-monorepo`        | 設置 Monorepo 專案 | 建立前端多版本 Monorepo 專案時  |
| `/add-shared-module`     | 新增 Shared 模組   | 在 Monorepo 中新增共用模組時    |
| `/add-production-build`  | 新增生產建置腳本   | 為現有專案設置生產建置配置時    |
| `/add-deployment-script` | 新增部署腳本       | 為現有專案設置 Cloud Run 部署時 |
| `/add-ui-components`     | 新增 UI 組件       | 需要安裝 ConfirmDialog/Toast 時 |
| `/add-theme-language`    | 新增主題/語言      | 需要安裝主題語言切換功能時      |
| `/add-error-handler`     | 新增錯誤處理       | 需要安裝統一錯誤處理機制時      |
| `/add-auth-frontend`     | 新增前端認證       | 需要安裝前端登入/註冊功能時     |
| `/add-auth-backend`      | 新增後端認證       | 需要安裝後端認證 API 時         |
| `/add-user-config`       | 新增使用者設定     | 需要儲存跨裝置的 User Config 時 |
| `/add-app-config`        | 新增 App 設定      | 需要管理全域系統設定或金鑰時    |

### 分階段執行大型功能

對於複雜功能，建議分階段執行：

1. **規劃階段**：「我想新增使用者收藏功能，請先幫我規劃實作方案」
2. **確認計畫**：審查 AI 生成的 `implementation_plan.md`，提出修改建議
3. **執行階段**：「計畫確認，請開始實作」
4. **測試階段**：「實作完成，我來測試一下」
5. **文檔階段**：「測試通過，請更新相關文檔」

### 自動執行 vs 手動確認

**🚀 可以自動執行（不需要確認）**

-   文檔更新
-   小型重構
-   錯誤修復
-   程式碼格式調整

告訴 AI：「請直接執行，不用等我確認」

**⚠️ 需要確認**

-   資料模型變更（可能影響現有資料）
-   API 變更（可能影響前端）
-   新增重要功能
-   刪除檔案或程式碼

AI 會先說明變更內容，等待您確認後才執行。

---

## 🎯 最佳實踐

### 1. 一次專注一個任務

✅ 好：「新增使用者收藏功能」

❌ 不好：「新增收藏功能、修復登入問題、優化搜尋效能、更新所有文檔」

### 2. 提供上下文

✅ 好：

```
修復 SSE 連線斷線問題
目前症狀：使用者在分析頁面停留 5 分鐘後，即時更新停止
```

❌ 不好：「修復 SSE」

### 3. 明確說明預期結果

✅ 好：

```
新增深色模式切換按鈕
- 位置：導航列右上角
- 使用 PrimeVue ToggleSwitch 組件
- 設定儲存在 localStorage
```

❌ 不好：「新增深色模式」

### 4. 善用 @ 引用

當討論特定檔案時，使用 @ 引用：

```
@[client/src/composables/useAuth.ts] 這個檔案的登入邏輯需要加入錯誤處理
```

### 5. 檢查變更後再提交

AI 完成變更後：

1. 查看修改的檔案
2. 測試功能是否正常
3. 確認無誤後才同意提交

---

## 🔧 維護指南

### 更新全域模板

當您在專案中發現更好的實踐或規範時，應該更新全域模板：

1. **修改模板文件**

```powershell
# 編輯全域模板中的規範文件
code C:\Dev\Templates\.agent-global\standards\core\development.md
```

2. **更新版本歷史**

在修改的文件底部更新版本歷史：

```markdown
## 版本歷史

| 版本 | 日期       | 說明          | 作者 |
| ---- | ---------- | ------------- | ---- |
| 1.1  | 2025-12-15 | 新增 XXX 規範 | -    |
| 1.0  | 2025-12-10 | 初始版本      | -    |
```

3. **同步到現有專案**

```powershell
# 將更新的規範複製到現有專案
Copy-Item -Path "C:\Dev\Templates\.agent-global\standards\core\development.md" `
          -Destination ".\MyProject\.agent\standards\core\development.md" `
          -Force
```

### 新增規範文件

如果需要新增規範文件：

1. **確定分類**：決定放在 `core/`, `api/`, `backend/`, 還是 `frontend/`
2. **創建文件**：使用 kebab-case 命名，例如 `new-feature-guidelines.md`
3. **遵循模板格式**：
    - 概述
    - 詳細規範
    - 範例
    - 檢查清單
    - 相關文檔
    - 版本歷史
4. **更新 README.md**：在規範文件說明中加入新文件的描述

### 新增工作流程

如果需要新增工作流程：

1. **創建文件**：`workflows/new-workflow.md`
2. **定義 frontmatter**：

```markdown
---
description: 工作流程的簡短描述
---
```

3. **撰寫步驟**：清晰、可執行的步驟
4. **更新 README.md**：在工作流程說明中加入新流程的描述

---

## 🤔 常見問題

### Q1: AI 不遵循我的規範怎麼辦？

**A**:

1. 確認規範檔案在 `.agent/standards/` 中
2. 明確告訴 AI：「請按照 XXX 規範執行」
3. 引用具體規範：「根據 @[.agent/standards/core/commit-guidelines.md]」

### Q2: 如何讓 AI 只修改特定檔案？

**A**:

```
只修改 @[client/src/views/HomePage.vue]，不要動其他檔案
```

### Q3: AI 的建議我不同意怎麼辦？

**A**:

```
我不同意這個方案，我希望使用 XXX 方式，原因是...
```

### Q4: 如何回溯 AI 的變更？

**A**: AI 不會自動提交，所以您可以：

```bash
git diff          # 查看變更
git checkout .    # 放棄所有變更
git checkout -- <file>  # 放棄特定檔案的變更
```

### Q5: AI 可以幫我 debug 嗎？

**A**: 可以！提供錯誤訊息和上下文：

```
執行 npm run dev 時出現錯誤：
[貼上錯誤訊息]

請幫我找出問題
```

---

## 🎓 進階技巧

### 1. 使用 Artifacts

AI 會為重要的分析和計畫建立 artifacts：

-   `implementation_plan.md` - 實作計畫
-   `walkthrough.md` - 完成報告
-   `task.md` - 任務清單

這些檔案在 `C:\Users\<你的使用者名稱>\.gemini\antigravity\brain\<conversation-id>\`

### 2. 批次處理

```
請依序執行以下任務：
1. 新增 User Model 的 favorites 欄位
2. 建立收藏 API
3. 新增前端收藏按鈕
4. 更新相關文檔

每個任務完成後暫停，讓我確認
```

### 3. 程式碼審查

```
請審查 @[server/src/controllers/authController.ts]
重點檢查：
- 錯誤處理是否完整
- 是否符合我們的編碼規範
- 有無安全性問題
```

---

## 📞 獲得幫助

如果遇到問題：

1. **查看規範文件**: `.agent/standards/` 中的相關規範
2. **查看 README.md**: 了解模板結構和檔案說明
3. **查看工作流程**: `.agent/workflows/` 中的標準流程
4. **詢問 AI**: 「請說明如何 XXX」
5. **提供更多上下文**: 貼上錯誤訊息、截圖等

---

## 📚 相關資源

-   **README.md** - 模板結構和檔案說明（給 AI Agent 看）
-   **standards/** - 詳細的技術規範
-   **workflows/** - 標準工作流程

---

## 版本歷史

| 版本 | 日期       | 說明                                  | 作者 |
| ---- | ---------- | ------------------------------------- | ---- |
| 1.5  | 2025-12-12 | 新增前端功能標準化 (UI, Auth, Config) | -    |
| 1.4  | 2025-12-12 | 新增 TypeScript 類型擴展標準          | -    |
| 1.3  | 2025-12-11 | 新增 /add-deployment-script workflow  | -    |
| 1.2  | 2025-12-11 | 新增 /add-production-build workflow   | -    |
| 1.1  | 2025-12-11 | 新增 Monorepo 規範和 Workflows        | -    |
| 1.0  | 2025-12-10 | 初始版本                              | -    |
