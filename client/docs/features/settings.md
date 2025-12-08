# 前端設定系統

## 概述

前端設定系統包含 API Key 管理和使用者偏好設定。

## 核心組件

### configStore

管理配置狀態。

**方法**:

-   `fetchUserConfig()`: 取得使用者配置
-   `updateUserConfig(data)`: 更新使用者配置

### SettingsPage

設定頁面,包含 API Key 管理和偏好設定。

相關文檔: [API Key 管理](./api-key-management.md), [配置 API](../../server/docs/api/config.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
