# 前端架構概覽

## 技術棧

-   **Vue 3**: Composition API
-   **TypeScript**: 類型安全
-   **Pinia**: 狀態管理
-   **Vue Router**: 路由管理
-   **PrimeVue v4**: UI 組件庫
-   **Tailwind CSS v4**: 樣式框架
-   **Axios**: HTTP 客戶端
-   **Chart.js**: 圖表庫

## 目錄結構

```
client/src/
├── components/        # 組件
│   ├── analysis/     # 分析組件
│   ├── charts/       # 圖表組件
│   ├── nav/          # 導航組件
│   ├── tables/       # 表格組件
│   └── ui/           # UI 組件
├── composables/      # Composables
├── config/           # 配置
├── locales/          # 國際化
├── router/           # 路由
├── stores/           # Pinia Stores
├── types/            # TypeScript 類型
├── utils/            # 工具函式
└── views/            # 頁面組件
```

## 核心模組

### 狀態管理 (Pinia)

-   `authStore`: 認證狀態
-   `analysisStore`: 分析狀態
-   `configStore`: 配置狀態

### 路由 (Vue Router)

-   路由守衛
-   動態路由
-   懶載入

相關文檔: [狀態管理](./state-management.md), [路由系統](./routing.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
