# 配置管理腳本

## 概述

本目錄包含應用配置的初始化和驗證腳本,用於管理應用的配置資料。

## 腳本清單

| 腳本                 | 說明           | 執行指令                |
| -------------------- | -------------- | ----------------------- |
| `init-app-config.ts` | 初始化應用配置 | `npm run config:init`   |
| `verify-config.ts`   | 驗證配置完整性 | `npm run config:verify` |

## 使用方式

### 初始化配置

```bash
# 初始化應用配置 (首次部署時執行)
npm run config:init
```

此腳本會建立:

-   預設的 API Key 配置
-   市場設定
-   系統參數

### 驗證配置

```bash
# 驗證配置是否完整且有效
npm run config:verify
```

此腳本會檢查:

-   必要的配置項目是否存在
-   API Key 是否有效
-   配置格式是否正確

## 使用場景

### 首次部署

1. 部署應用
2. 執行 `npm run config:init` 初始化配置
3. 執行 `npm run config:verify` 驗證配置

### 配置更新後

1. 修改配置
2. 執行 `npm run config:verify` 確認配置有效

### 故障排除

1. 執行 `npm run config:verify` 檢查配置問題
2. 根據錯誤訊息修正配置

## 相關文檔

-   [配置管理](../../docs/guides/configuration.md)
-   [API Key 管理](../../docs/features/api-key-management.md)

## 版本歷史

| 版本 | 日期       | 說明                       | 作者 |
| ---- | ---------- | -------------------------- | ---- |
| 1.0  | 2025-12-10 | 初始版本,重組 scripts 目錄 | -    |
