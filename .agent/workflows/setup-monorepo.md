---
description: 設置 pnpm Workspace Monorepo 專案的標準流程
---

# Setup Monorepo Workflow

## 概述

此 workflow 用於從零開始設置一個 pnpm workspace monorepo 專案，包括初始化 workspace、建立基本 package 結構、配置統一的開發工具等。

---

## 前置條件

-   已安裝 Node.js (v20.19.0+ 或 v22.12.0+)
-   已安裝 pnpm (`npm install -g pnpm`)
-   已安裝 Git

---

## 步驟

### 0. 確定專案名稱

**詢問使用者**：「請提供專案的 scope name（例如：pos-system、my-company）」

> [!IMPORTANT]
> 此名稱將用於：
>
> -   根目錄 package.json 的 `name` 欄位
> -   所有 packages 的 scoped name（例如：`@pos-system/app`、`@pos-system/web`、`@pos-system/shared`）
> -   根目錄 scripts 中的 filter 名稱
>
> 後續步驟中的 `<project-name>` 將替換為使用者提供的名稱。

### 1. 建立專案目錄

```bash
# 建立並進入專案目錄
mkdir monorepo
cd monorepo
```

### 2. 初始化 Git

```bash
git init
```

### 3. 建立 pnpm workspace 配置

建立 `pnpm-workspace.yaml`:

```yaml
packages:
    - "packages/*"
```

### 4. 建立根目錄 package.json

建立 `package.json`:

```json
{
    "name": "<project-name>",
    "version": "1.0.0",
    "private": true,
    "scripts": {
        "dev:app": "pnpm --filter @<project-name>/app dev",
        "dev:web": "pnpm --filter @<project-name>/web dev",
        "build:app": "pnpm --filter @<project-name>/app build",
        "build:web": "pnpm --filter @<project-name>/web build",
        "build:all": "pnpm -r build",
        "lint": "pnpm -r lint",
        "type-check": "pnpm -r type-check",
        "test": "pnpm -r test"
    },
    "devDependencies": {
        "@types/node": "^24.10.1",
        "@vue/eslint-config-typescript": "^14.6.0",
        "eslint": "^9.39.1",
        "eslint-plugin-vue": "~10.5.1",
        "jiti": "^2.6.1",
        "typescript": "~5.9.3"
    }
}
```

### 5. 建立基本目錄結構

```bash
# 建立 packages 目錄
mkdir packages

# 建立 shared package
mkdir -p packages/shared/src
```

### 6. 建立 Shared Package

建立 `packages/shared/package.json`:

```json
{
    "name": "@<project-name>/shared",
    "version": "0.0.0",
    "private": true,
    "type": "module",
    "main": "./src/index.ts",
    "exports": {
        ".": "./src/index.ts",
        "./interfaces/*": "./src/interfaces/*.ts",
        "./services/*": "./src/services/*.ts",
        "./utils/*": "./src/utils/*.ts"
    },
    "scripts": {
        "build": "vite build && vue-tsc --emitDeclarationOnly",
        "type-check": "vue-tsc --noEmit"
    },
    "peerDependencies": {
        "vue": "^3.5.0"
    },
    "devDependencies": {
        "@types/node": "^24.10.1",
        "@vitejs/plugin-vue": "^6.0.2",
        "@vue/tsconfig": "^0.8.1",
        "typescript": "~5.9.0",
        "vite": "^7.2.6",
        "vue": "^3.5.25",
        "vue-tsc": "^3.1.5"
    }
}
```

建立 `packages/shared/src/index.ts`:

```typescript
// 主要 export 入口
export * from "./interfaces";
export * from "./services";
export * from "./utils";
```

建立 `packages/shared/tsconfig.json`:

```json
{
    "extends": "../../tsconfig.base.json",
    "compilerOptions": {
        "outDir": "./dist",
        "rootDir": "./src"
    },
    "include": ["src/**/*"]
}
```

建立 `packages/shared/vite.config.ts`:

````typescript
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";

export default defineConfig({
    plugins: [vue()],
    build: {
        lib: {
            entry: resolve(__dirname, "src/index.ts"),
            name: "Shared",
            fileName: "index",
        },
        rollupOptions: {
            external: ["vue"],
        },
    },
});

### 7. 建立 App Package（可選）

如果需要 App 版本，使用完整的前端技術棧：

> [!IMPORTANT]
> **使用 Setup Client Workflow**：
> 建議使用 [Setup Client Workflow](./setup-client.md) 來設置 app package，以包含完整的前端技術棧：
> - Vue 3 + TypeScript
> - Vite
> - Tailwind CSS v4
> - PrimeVue v4
> - Vue Router + Pinia
> - vue-i18n
> - PrimeVueResolver（自動導入組件）

**簡化步驟**（如果只需要基本設置）：

```bash
# 使用 Vite 建立 Vue 3 專案
cd packages
pnpm create vite app --template vue-ts
cd app

# 修改 package.json 的 name
# "name": "@<project-name>/app"

# 新增 shared 依賴
pnpm add @<project-name>/shared@workspace:*
````

**完整設置**：

-   參考 [Setup Client Workflow](./setup-client.md) 的步驟 2-13
-   在 `packages/app/` 目錄中執行相關設置
-   確保 package.json 的 name 使用 scoped name

### 8. 建立 Web Package（可選）

如果需要 Web 版本，同樣使用完整的前端技術棧：

> [!IMPORTANT] > **使用 Setup Client Workflow**：
> 建議使用 [Setup Client Workflow](./setup-client.md) 來設置 web package。

**簡化步驟**（如果只需要基本設置）：

```bash
# 使用 Vite 建立 Vue 3 專案
cd packages
pnpm create vite web --template vue-ts
cd web

# 修改 package.json 的 name
# "name": "@<project-name>/web"

# 新增 shared 依賴
pnpm add @<project-name>/shared@workspace:*
```

**完整設置**：

-   參考 [Setup Client Workflow](./setup-client.md) 的步驟 2-13
-   在 `packages/web/` 目錄中執行相關設置
-   確保 package.json 的 name 使用 scoped name

### 9. 配置 TypeScript

建立根目錄 `tsconfig.base.json`:

```json
{
    "compilerOptions": {
        "target": "ES2020",
        "module": "ESNext",
        "lib": ["ES2020", "DOM", "DOM.Iterable"],
        "moduleResolution": "bundler",
        "strict": true,
        "skipLibCheck": true,
        "esModuleInterop": true,
        "resolveJsonModule": true,
        "isolatedModules": true,
        "noEmit": true
    }
}
```

### 10. 配置 ESLint

建立根目錄 `eslint.config.ts`:

```typescript
import js from "@eslint/js";
import typescript from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";
import vue from "eslint-plugin-vue";
import vueParser from "vue-eslint-parser";

export default [
    js.configs.recommended,
    {
        files: ["**/*.{js,ts,vue}"],
        languageOptions: {
            parser: vueParser,
            parserOptions: {
                parser: typescriptParser,
                ecmaVersion: "latest",
                sourceType: "module",
            },
        },
        plugins: {
            "@typescript-eslint": typescript,
            vue,
        },
        rules: {
            ...typescript.configs.recommended.rules,
            ...vue.configs["vue3-recommended"].rules,
        },
    },
];
```

### 11. 配置 Git

建立 `.gitignore`:

```
# Dependencies
node_modules/
pnpm-lock.yaml

# Build outputs
dist/
*.local

# IDE
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
.idea/

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*
pnpm-debug.log*

# Environment
.env
.env.local
```

建立 `.gitattributes`:

```
# Auto detect text files and perform LF normalization
* text=auto

# Force LF for specific files
*.ts text eol=lf
*.js text eol=lf
*.vue text eol=lf
*.json text eol=lf
*.md text eol=lf
```

### 12. 配置 VSCode

建立 `.vscode/settings.json`:

```json
{
    "editor.formatOnSave": true,
    "editor.codeActionsOnSave": {
        "source.fixAll.eslint": "explicit"
    },
    "eslint.validate": ["javascript", "typescript", "vue"]
}
```

建立 `.vscode/extensions.json`:

```json
{
    "recommendations": ["Vue.volar", "dbaeumer.vscode-eslint", "EditorConfig.EditorConfig"]
}
```

### 13. 建立 EditorConfig

建立 `.editorconfig`:

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.md]
trim_trailing_whitespace = false
```

### 14. 安裝依賴

```bash
# 回到根目錄
cd ../..

# 安裝所有依賴
pnpm install
```

### 15. 驗證設置

```bash
# 驗證 type checking
pnpm -r type-check

# 驗證 linting
pnpm -r lint

# 嘗試建置
pnpm -r build
```

### 16. 初始 Commit

```bash
git add .
git commit -m "chore: 初始化 monorepo 專案結構"
```

---

## 驗證清單

完成後，確認以下項目：

-   [ ] `pnpm-workspace.yaml` 已建立
-   [ ] 根目錄 `package.json` 已配置
-   [ ] `packages/shared` 已建立並配置
-   [ ] TypeScript 配置已完成（`tsconfig.base.json`）
-   [ ] ESLint 配置已完成（`eslint.config.ts`）
-   [ ] Git 配置已完成（`.gitignore`、`.gitattributes`）
-   [ ] VSCode 配置已完成（`.vscode/`）
-   [ ] EditorConfig 已建立（`.editorconfig`）
-   [ ] `pnpm install` 成功執行
-   [ ] `pnpm -r type-check` 通過
-   [ ] `pnpm -r lint` 通過
-   [ ] 初始 commit 已完成

---

## 下一步

1. 根據需求建立 app 或 web packages
2. 在 shared package 中新增共用模組
3. 開始開發功能

---

## 相關文檔

-   [Monorepo 開發規範](../standards/core/monorepo.md)
-   [Shared Package 設計規範](../standards/core/shared-package.md)
-   [Add Shared Module Workflow](./add-shared-module.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
