---
description: 設置新專案的基本結構
---

# 設置新專案 (Setup New Project)

## 概述

本工作流程用於初始化新專案的基本結構，包括複製 `.agent` 模板、初始化 Git、創建基本文檔。

**適用場景**：

-   開始新專案時
-   需要標準化專案結構時

---

## 📋 執行步驟

### 1. 創建專案目錄

```powershell
# 創建專案根目錄
New-Item -ItemType Directory -Path "MyNewProject" -Force
Set-Location "MyNewProject"
```

### 2. 複製 .agent 模板

```powershell
# 完整複製全域模板
Copy-Item -Path "C:\Dev\Templates\.agent-global" -Destination ".agent" -Recurse

# 或選擇性複製（只複製需要的部分）
New-Item -ItemType Directory -Path ".agent\standards" -Force
Copy-Item -Path "C:\Dev\Templates\.agent-global\standards\*" -Destination ".agent\standards" -Recurse
Copy-Item -Path "C:\Dev\Templates\.agent-global\workflows" -Destination ".agent\workflows" -Recurse
Copy-Item -Path "C:\Dev\Templates\.agent-global\README.md" -Destination ".agent\README.md"
Copy-Item -Path "C:\Dev\Templates\.agent-global\DEVELOPER_GUIDE.md" -Destination ".agent\DEVELOPER_GUIDE.md"
```

### 3. 初始化 Git

```powershell
# 初始化 Git repository
git init

# 創建 .gitignore
@"
# Dependencies
node_modules/
.pnpm-store/

# Build outputs
dist/
build/
*.tsbuildinfo

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log
npm-debug.log*

# Testing
coverage/
.nyc_output/

# Temporary files
*.tmp
.cache/
"@ | Out-File -FilePath ".gitignore" -Encoding utf8
```

### 4. 創建基本 README.md

```powershell
# 創建專案 README
@"
# MyNewProject

## 概述

[專案簡介]

## 技術棧

- **前端**：Vue 3 + TypeScript + Tailwind CSS v4 + PrimeVue v4
- **後端**：Node.js + TypeScript + Express + MongoDB
- **開發規範**：參考 \`.agent/\` 目錄

## 快速開始

### 前端

\`\`\`powershell
cd client
npm install
npm run dev
\`\`\`

### 後端

\`\`\`powershell
cd server
npm install
npm run dev
\`\`\`

## 開發規範

詳細的開發規範請參考：
- \`.agent/DEVELOPER_GUIDE.md\` - 開發者指南
- \`.agent/README.md\` - 規範索引

## 工作流程

使用標準工作流程：
- \`/add-feature\` - 新增功能
- \`/fix-bug\` - 修復錯誤
- \`/update-docs\` - 更新文檔

## 授權

[授權資訊]
"@ | Out-File -FilePath "README.md" -Encoding utf8
```

### 5. 創建專案目錄結構

```powershell
# 創建基本目錄
New-Item -ItemType Directory -Path "docs" -Force
New-Item -ItemType Directory -Path "docs\api" -Force
New-Item -ItemType Directory -Path "docs\architecture" -Force
New-Item -ItemType Directory -Path "docs\guides" -Force

# 如果需要前端專案
# New-Item -ItemType Directory -Path "client" -Force

# 如果需要後端專案
# New-Item -ItemType Directory -Path "server" -Force
```

### 6. 初始 Commit

```powershell
# 添加所有文件
git add .

# 初始提交
git commit -m "chore: 初始化專案結構

- 複製 .agent 模板
- 創建基本目錄結構
- 設置 Git 和 .gitignore
- 創建 README.md"
```

---

## ✅ 檢查清單

完成後確認：

-   [ ] `.agent/` 目錄已複製
-   [ ] Git 已初始化
-   [ ] `.gitignore` 已創建
-   [ ] `README.md` 已創建
-   [ ] 基本目錄結構已建立
-   [ ] 初始 commit 已完成

---

## 🔄 後續步驟

根據專案類型，執行對應的設置流程：

-   **前端專案**：執行 `/setup-client` workflow
-   **後端專案**：執行 `/setup-server` workflow
-   **全端專案**：依序執行 `/setup-server` 和 `/setup-client`

---

## 📚 相關文檔

-   [開發者指南](.agent/DEVELOPER_GUIDE.md)
-   [規範索引](.agent/README.md)
-   [前端設置](./setup-client.md)
-   [後端設置](./setup-server.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-11 | 初始版本 | -    |
