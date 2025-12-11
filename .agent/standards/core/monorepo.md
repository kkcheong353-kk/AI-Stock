---
description: Monorepo 開發規範 - pnpm Workspace 專案的開發標準
---

# Monorepo 開發規範

## 概述

本文檔定義了使用 **pnpm Workspace** 管理的 monorepo 專案的開發規範，包括專案結構、指令使用、package 管理、開發流程等。

---

## 🎯 適用場景

### 主要使用場景：前端多版本管理

Monorepo 最適合用於管理**同一應用的多個前端版本**，例如：

-   **App 版本**（桌面應用或行動應用）
-   **Web 版本**（網頁應用）
-   **Shared 程式碼**（共用的組件、邏輯、類型定義）

**為什麼適合？**

-   ✅ 多個前端版本之間有大量共用程式碼
-   ✅ 需要統一的技術棧和開發工具
-   ✅ 需要同步更新和測試
-   ✅ 類型定義和介面可以完全共享

### 不建議的使用場景：包含後端

**後端建議保持獨立專案**，原因：

-   ❌ Frontend 和 Backend 之間共用程度低（只有 API 類型定義）
-   ❌ 部署週期和擴展需求通常不同
-   ❌ 技術棧差異大，放一起沒有太多協同效益
-   ❌ 增加 monorepo 複雜度，但收益不大

**建議的專案結構**：

```
YourProject/
├── monorepo/          # 前端 monorepo（本規範適用）
│   ├── packages/
│   │   ├── app/
│   │   ├── web/
│   │   └── shared/
│   └── ...
│
└── server/           # 獨立的後端專案
    └── ...
```

> [!TIP] > **類型共享解決方案**：
>
> -   在 `shared` package 中手動維護與 backend API 一致的類型定義
> -   或使用 OpenAPI/Swagger 自動生成 TypeScript 類型
> -   或建立 script 從 backend 複製類型定義到 shared

---

## 🏗️ 專案結構規範

### 標準目錄結構

```
monorepo/
├── .agent/                  # Agent 規範與工作流程
├── .vscode/                 # VSCode 統一配置
├── .editorconfig           # 編輯器統一配置
├── .gitignore              # Git 忽略規則
├── .gitattributes          # Git 屬性配置
├── package.json            # 根目錄 package 配置
├── pnpm-workspace.yaml     # Workspace 定義
├── pnpm-lock.yaml          # 依賴鎖定檔案
├── eslint.config.ts        # 統一 ESLint 配置
├── tsconfig.base.json      # 基礎 TypeScript 配置
└── packages/               # 所有 packages
    ├── app/                # 應用程式 package
    ├── web/                # 網頁 package
    └── shared/             # 共用程式碼 package
```

### 配置檔案位置規範

> [!IMPORTANT] > **統一配置原則**: 所有跨 package 共用的配置檔案必須放在根目錄。

**根目錄配置檔案**:

-   `.vscode/` - VSCode 設定（extensions、settings）
-   `.editorconfig` - 編輯器格式設定
-   `.gitignore` - Git 忽略規則
-   `.gitattributes` - Git 屬性（換行符、編碼等）
-   `eslint.config.ts` - ESLint 規則
-   `tsconfig.base.json` - TypeScript 基礎配置

**Package 特定配置**:

-   `tsconfig.json` - 繼承 `tsconfig.base.json`
-   `vite.config.ts` - Vite 建置配置
-   `package.json` - Package 依賴與 scripts

---

## 📦 Package 命名規範

### Scoped Name 規範

**所有 packages 必須使用 scoped name**，格式為 `@<scope>/<package-name>`

✅ 正確範例：

```json
{
    "name": "@pos-system/app",
    "name": "@pos-system/web",
    "name": "@pos-system/shared"
}
```

❌ 錯誤範例：

```json
{
    "name": "app", // ❌ 缺少 scope
    "name": "pos-app", // ❌ 缺少 scope
    "name": "PosApp" // ❌ 大小寫錯誤
}
```

### 命名原則

1. **Scope 名稱**: 使用專案或組織名稱（kebab-case）
2. **Package 名稱**: 簡短、描述性（kebab-case）
3. **一致性**: 所有 packages 使用相同的 scope

**範例**:

-   `@pos-system/app` - 應用程式版本
-   `@pos-system/web` - 網頁版本
-   `@pos-system/shared` - 共用程式碼
-   `@pos-system/admin` - 管理後台（如果有）

---

## 🔧 pnpm Workspace 指令規範

### 基本指令

#### 安裝依賴

```bash
# 安裝所有 packages 的依賴
pnpm install

# 只安裝特定 package 的依賴
pnpm --filter @pos-system/web install
```

#### 執行 Scripts

```bash
# 在所有 packages 執行指令（recursive）
pnpm -r dev
pnpm -r build
pnpm -r lint
pnpm -r test

# 在特定 package 執行指令
pnpm --filter @pos-system/app dev
pnpm --filter @pos-system/web build
pnpm --filter @pos-system/shared type-check
```

#### 新增依賴

```bash
# 為特定 package 新增依賴
pnpm --filter @pos-system/web add axios
pnpm --filter @pos-system/app add -D @types/node

# 為根目錄新增依賴（全域開發工具）
pnpm add -w -D typescript
pnpm add -w -D eslint
```

### 指令使用時機

| 指令                        | 使用時機                         | 範例                                |
| --------------------------- | -------------------------------- | ----------------------------------- |
| `pnpm install`              | 初始化專案、新增依賴後           | `pnpm install`                      |
| `pnpm -r <cmd>`             | 需要在所有 packages 執行相同指令 | `pnpm -r build`                     |
| `pnpm --filter <pkg> <cmd>` | 只需要操作特定 package           | `pnpm --filter @pos-system/web dev` |
| `pnpm add -w <pkg>`         | 新增全域開發工具                 | `pnpm add -w -D prettier`           |

### 常用指令組合

```bash
# 清除所有 node_modules 並重新安裝
rm -rf node_modules packages/*/node_modules
pnpm install

# 建置所有 packages
pnpm -r build

# 只建置 shared 和 web
pnpm --filter @pos-system/shared build
pnpm --filter @pos-system/web build

# 同時執行多個 package 的開發模式（需要多個終端機）
# 終端機 1
pnpm --filter @pos-system/app dev
# 終端機 2
pnpm --filter @pos-system/web dev
```

---

## 🔗 Workspace 依賴管理

### Workspace 依賴語法

**使用 `workspace:*` 語法引用同一 monorepo 中的 packages**

✅ 正確範例：

```json
{
    "name": "@pos-system/web",
    "dependencies": {
        "@pos-system/shared": "workspace:*"
    }
}
```

❌ 錯誤範例：

```json
{
    "dependencies": {
        "@pos-system/shared": "^1.0.0", // ❌ 不應使用版本號
        "@pos-system/shared": "file:../shared" // ❌ 不應使用 file 協議
    }
}
```

### 依賴類型選擇

```json
{
    "dependencies": {
        // 執行時需要的依賴
        "vue": "^3.5.25",
        "@pos-system/shared": "workspace:*"
    },
    "devDependencies": {
        // 只在開發時需要的依賴
        "@types/node": "^24.10.1",
        "vite": "^7.2.4"
    },
    "peerDependencies": {
        // 由使用者提供的依賴（通常用於 library）
        "vue": "^3.5.0"
    }
}
```

### 避免循環依賴

> [!CAUTION] > **絕對禁止 (MUST NOT)** 建立循環依賴。

❌ 錯誤範例：

```
app → shared → app  // ❌ 循環依賴
web → shared → web  // ❌ 循環依賴
```

✅ 正確範例：

```
app → shared  // ✅ 單向依賴
web → shared  // ✅ 單向依賴
```

**依賴方向原則**:

-   `shared` 不應該依賴 `app` 或 `web`
-   `app` 和 `web` 可以依賴 `shared`
-   `app` 和 `web` 之間不應該互相依賴

---

## 🛠️ 開發流程規範

### 開發模式

#### 單一 Package 開發

```bash
# 只開發 web package
cd monorepo
pnpm --filter @pos-system/web dev
```

#### 多 Package 同時開發

當需要同時修改 `shared` 和 `web` 時：

```bash
# 終端機 1: 執行 web 開發模式
pnpm --filter @pos-system/web dev

# 終端機 2: 執行 shared 的 watch mode（如果有）
pnpm --filter @pos-system/shared dev
```

**熱重載機制**:

-   Vite 會自動監聽 workspace 依賴的變更
-   修改 `shared` 的程式碼後，`web` 會自動熱重載
-   不需要手動重新建置 `shared`

### 建置流程

#### 開發建置

```bash
# 建置特定 package
pnpm --filter @pos-system/web build

# 建置所有 packages
pnpm -r build
```

#### 生產建置

```bash
# 1. 清除舊的建置產物
pnpm -r clean  # 如果有定義 clean script

# 2. 依序建置（dependencies first）
pnpm --filter @pos-system/shared build
pnpm --filter @pos-system/app build
pnpm --filter @pos-system/web build

# 或使用 pnpm 自動處理依賴順序
pnpm -r build
```

### 程式碼驗證

```bash
# 1. Type checking
pnpm -r type-check

# 2. Linting
pnpm -r lint

# 3. Testing（如果有）
pnpm -r test

# 4. Building
pnpm -r build
```

---

## 📝 根目錄 Scripts 規範

### 標準 Scripts

根目錄的 `package.json` 應該提供便捷的 scripts：

```json
{
    "scripts": {
        // 開發模式
        "dev:app": "pnpm --filter @pos-system/app dev",
        "dev:web": "pnpm --filter @pos-system/web dev",

        // 建置
        "build:app": "pnpm --filter @pos-system/app build",
        "build:web": "pnpm --filter @pos-system/web build",
        "build:all": "pnpm -r build",

        // 程式碼品質
        "lint": "pnpm -r lint",
        "type-check": "pnpm -r type-check",
        "test": "pnpm -r test",

        // 清理
        "clean": "pnpm -r clean"
    }
}
```

### 命名規範

-   使用 `:` 分隔指令類型和目標 package
-   使用 `all` 表示所有 packages
-   保持一致的命名風格

---

## 🚀 部署規範

### 獨立部署

每個 package 可以獨立部署：

```bash
# 只部署 web
pnpm --filter @pos-system/web build
# 將 packages/web/dist 部署到伺服器

# 只部署 app
pnpm --filter @pos-system/app build
# 將 packages/app/dist 打包為應用程式
```

### 依賴順序

如果需要建置多個 packages，確保依賴順序正確：

1. 先建置 `shared`
2. 再建置 `app` 和 `web`

pnpm 會自動處理依賴順序，但手動建置時需注意。

---

## 🔍 常見問題

### Q: 為什麼要使用 scoped name？

A:

-   ✅ 避免與其他 packages 名稱衝突
-   ✅ 保持命名一致性
-   ✅ 更專業的 monorepo 實踐
-   ✅ 易於識別 packages 來源

### Q: `workspace:*` 和版本號有什麼差別？

A:

-   `workspace:*`: 使用本地的 package，直接連結
-   `^1.0.0`: 從 npm 下載指定版本

在 monorepo 中，內部 packages 必須使用 `workspace:*`。

### Q: 修改 shared 後，app/web 需要重新 build 嗎？

A:

-   **開發模式**: 不用，Vite 會自動熱重載
-   **生產建置**: 需要，確保使用最新的 shared 程式碼

### Q: 如何只安裝某個 package 的依賴？

A:

```bash
pnpm --filter @pos-system/web install
```

### Q: 如何新增全域的開發工具？

A:

```bash
pnpm add -w -D prettier
```

`-w` 表示 workspace root（根目錄）。

---

## 相關文檔

-   [核心開發規範](./development.md) - 基礎開發原則
-   [Shared Package 設計規範](./shared-package.md) - Shared package 詳細設計規範
-   [Setup Monorepo Workflow](../../workflows/setup-monorepo.md) - Monorepo 設置工作流程
-   [Add Shared Module Workflow](../../workflows/add-shared-module.md) - 新增 shared 模組工作流程

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
