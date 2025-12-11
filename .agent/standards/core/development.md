---
description: 核心開發規範 - 適用於所有專案的基礎開發原則
---

# 核心開發規範 (Core Development Standards)

## 概述

本文檔定義了所有專案必須遵循的核心開發規範，包括語言使用、技術棧偏好、專案類型識別、執行環境規範等。

---

## 📝 語言與溝通規範

### 程式碼命名

**所有程式碼識別符（變數、函式、類別名稱等）必須使用英文命名**

✅ 正確範例：

```typescript
const userName = "Richard";
function calculateTotal(items: Item[]): number {}
class UserService {}
```

❌ 錯誤範例：

```typescript
const 使用者名稱 = "Richard"; // ❌ 不可使用中文
function 計算總額(items: Item[]): number {} // ❌
```

### 程式碼註釋

**所有程式碼註釋必須使用繁體中文撰寫**

✅ 正確範例：

```typescript
// 計算購物車總金額
function calculateTotal(items: Item[]): number {
    // 過濾掉無效的商品
    const validItems = items.filter((item) => item.price > 0);

    // 累加所有商品價格
    return validItems.reduce((sum, item) => sum + item.price, 0);
}
```

❌ 錯誤範例：

```typescript
// Calculate cart total  // ❌ 不可使用英文註釋
function calculateTotal(items: Item[]): number {
    // Filter invalid items  // ❌
    const validItems = items.filter((item) => item.price > 0);
    return validItems.reduce((sum, item) => sum + item.price, 0);
}
```

### AI Agent 溝通

**所有對使用者的直接回應、建議和解釋，都必須使用繁體中文**

這包括：

-   分析結果說明
-   建議的修改方案
-   錯誤訊息解釋
-   進度報告
-   確認訊息

---

## 🛠️ 技術棧偏好

### 前端網頁專案 (Web Frontend Projects)

**框架與語言**：

-   **必須**使用 **Vue 3** 框架（Composition API）
-   **必須**搭配 **TypeScript** 進行類型檢查與開發

**樣式與 UI**：

-   樣式框架：**Tailwind CSS v4**
-   UI 組件庫：**PrimeVue v4**

**PrimeVue 組件淘汰規範（V4 強制）**：

> [!CAUTION] > **絕對禁止 (MUST NOT)** 使用 PrimeVue 中任何已被淘汰 (Deprecated) 的組件。

必須遵守的替換規則：

-   下拉選單：**必須**使用 `Select`（而非 `Dropdown`）
-   開關切換：**必須**使用 `ToggleSwitch`（而非 `InputSwitch`）

### 後端服務專案 (Backend Service Projects)

**運行環境與語言**：

-   **必須**使用 **Node.js** 運行環境
-   **必須**搭配 **TypeScript** 進行後端程式碼開發

**框架選擇**（依專案需求）：

-   Express.js（輕量級）
-   Fastify（高效能）
-   NestJS（企業級）

### .NET 桌面應用專案 (.NET Desktop Application Projects)

**框架與語言**：

-   使用 **.NET 6** 或更高版本
-   使用 **C#** 作為主要開發語言

**UI 框架**：

-   桌面應用使用 **WPF** (Windows Presentation Foundation)
-   遵循 **MVVM** (Model-View-ViewModel) 架構模式

**程式碼風格**：

-   遵循 C# 命名慣例：
    -   PascalCase for classes/methods
    -   camelCase for local variables
-   註釋必須使用**繁體中文**

---

## 🎯 專案類型自動識別

AI Agent 應根據專案結構自動識別專案類型：

### 識別規則

| 專案類型            | 識別條件                                             | 應用規範                                 |
| ------------------- | ---------------------------------------------------- | ---------------------------------------- |
| **Monorepo (pnpm)** | 存在 `pnpm-workspace.yaml`                           | pnpm workspace + 各 package 對應規範     |
| **Web Frontend**    | 存在 `package.json` 且包含 Vue 相關依賴              | Vue 3 + TypeScript + Tailwind + PrimeVue |
| **Backend Service** | 存在 `package.json` 且包含 Express/Fastify/NestJS 等 | Node.js + TypeScript                     |
| **.NET Desktop**    | 存在 `.csproj` 檔案                                  | .NET 6+ + C# + WPF + MVVM                |

### 自動套用規範

識別專案類型後，Agent 應自動套用對應的：

-   技術棧要求
-   程式碼風格
-   建置與測試指令
-   偵錯流程

---

## 🏗️ 模組化原則

**凡是具備獨立功能或邏輯的程式碼片段，都應該被設計成模組 (Module) 結構**

### 模組化設計原則

1. **單一職責** - 每個模組只負責一個明確的功能
2. **高內聚低耦合** - 模組內部緊密相關，模組之間鬆散耦合
3. **可重用性** - 模組應該可以在不同場景下重用
4. **可測試性** - 模組應該易於單元測試

### 範例

✅ 好的模組化設計：

```typescript
// utils/dateFormatter.ts - 日期格式化模組
export function formatDate(date: Date, format: string): string {
    // 實作
}

// utils/validator.ts - 驗證模組
export function validateEmail(email: string): boolean {
    // 實作
}

// services/userService.ts - 使用者服務模組
import { validateEmail } from "@/utils/validator";

export class UserService {
    async createUser(email: string) {
        if (!validateEmail(email)) {
            throw new Error("Invalid email");
        }
        // 實作
    }
}
```

❌ 不好的設計：

```typescript
// 所有功能都塞在一個檔案裡
function doEverything() {
    // 格式化日期
    // 驗證 email
    // 建立使用者
    // 發送通知
    // ...
}
```

---

## 💻 執行環境規範

### 作業系統

**執行環境鎖定**: Agent 的指令執行環境是 **Windows** 系統

請優先生成 **Windows 相容**的指令，例如：

-   使用 PowerShell 語法
-   路徑使用反斜線 `\`（或正斜線 `/` 也可）
-   考慮 Windows 特有的環境變數

### 本地指令執行規範

#### Node.js 專案

**必須**透過 **`npx`** 或 **`npm run <script-name>`** 的方式呼叫專案本地安裝的工具

✅ 正確方式：

```bash
npx tsc
npm run build
npm run test
```

❌ 錯誤方式：

```bash
tsc  # ❌ 可能找不到本地安裝的 tsc
```

#### pnpm Workspace 專案

**必須**使用 **pnpm** 指令管理 monorepo：

✅ 正確方式：

```bash
# 安裝所有依賴
pnpm install

# 在所有 package 執行指令
pnpm -r build
pnpm -r lint

# 在特定 package 執行指令
pnpm --filter @pos-system/web dev
pnpm --filter @pos-system/app build

# 新增依賴
pnpm --filter @pos-system/web add axios
pnpm add -w -D typescript  # 根目錄
```

❌ 錯誤方式：

```bash
npm install  # ❌ 應使用 pnpm
cd packages/web && npm run dev  # ❌ 應使用 pnpm --filter
```

#### .NET 專案

使用標準 .NET CLI 指令：

```bash
dotnet build
dotnet run
dotnet test
```

---

## 🐛 偵錯與程式碼驗證

### Node.js 專案

**禁止動作**：

-   在程式碼錯誤檢查或調試前，**不得**執行 `npm run dev`

**允許動作**：

-   應執行 **`tsc`** 或專案的 **`BUILD` 指令**來靜態驗證程式碼

範例流程：

```bash
# 1. 先建置檢查錯誤
npm run build

# 2. 確認無錯誤後才執行開發伺服器
npm run dev
```

### .NET 專案

**驗證流程**：

```bash
# 1. 編譯驗證
dotnet build

# 2. 執行單元測試（必要時）
dotnet test

# 3. 執行應用程式
dotnet run
```

---

## 📁 檔案操作規範

### 編碼格式

**當使用工具進行文件操作時，必須明確確保操作是以 UTF-8 編碼進行**

這確保：

-   繁體中文正確顯示
-   跨平台相容性
-   避免亂碼問題

### 路徑規範

**指令執行安全**：

-   在執行任何終端機指令之前，必須先使用**絕對路徑**切換到正確的目標資料夾
-   避免相對路徑造成的執行錯誤

---

## 🤝 AI Agent 協作規範

### 核心原則：分析與討論優先

> [!IMPORTANT]
> 在執行任何涉及修改、生成程式碼、或運行可能產生副作用的指令時，Agent **必須先停止執行**。

### 協作流程

1. **分析階段**

    - Agent 分析需求和現有程式碼
    - 識別需要修改的部分
    - 評估潛在影響

2. **說明階段**

    - Agent 用**繁體中文**向使用者詳細說明：
        - 分析結果
        - 建議的修改方案
        - 即將執行的步驟
        - 可能的風險或影響

3. **確認階段**

    - 等待使用者明確的**確認指令**
    - 確認指令範例：
        - "請進行修改"
        - "確認執行"
        - "開始實作"
        - "OK"

4. **執行階段**
    - **只有**在收到確認後，Agent 才能：
        - 修改程式碼
        - 執行指令
        - 建立/刪除檔案

### 例外情況

以下情況可以自動執行（不需確認）：

-   查看檔案內容
-   搜尋程式碼
-   列出目錄
-   讀取文檔
-   靜態分析

---

## 🏢 Monorepo 專案規範

### 專案識別

當專案根目錄存在 `pnpm-workspace.yaml` 時，識別為 pnpm monorepo 專案。

### 基本原則

1. **統一配置** - ESLint、TypeScript、Git 配置放在根目錄
2. **Scoped Name** - 使用 scoped name（如 `@pos-system/app`、`@pos-system/web`）
3. **Workspace 依賴** - 使用 `workspace:*` 語法
4. **指令執行** - 使用 pnpm workspace 指令（`pnpm -r`、`pnpm --filter`）

### 詳細規範

完整的 monorepo 開發規範請參考：

-   [Monorepo 開發規範](./monorepo.md) - pnpm Workspace 專案的完整規範
-   [Shared Package 設計規範](./shared-package.md) - 可重用模組的設計標準

---

## 相關文檔

-   [Commit 規範](./commit-guidelines.md) - Git Commit 訊息規範
-   [文檔規範](./documentation.md) - 文檔撰寫規範
-   [Monorepo 開發規範](./monorepo.md) - pnpm Workspace 專案規範
-   [Shared Package 設計規範](./shared-package.md) - 可重用模組設計規範
-   [API 開發規範](./api-development.md) - API 設計與開發規範
-   [資料庫設計規範](./database-schema-guidelines.md) - 資料庫 Schema 設計規範

---

## 版本歷史

| 版本 | 日期       | 說明                                 | 作者 |
| ---- | ---------- | ------------------------------------ | ---- |
| 1.0  | 2025-12-10 | 初始版本（整合 MEMORY[user_global]） | -    |
