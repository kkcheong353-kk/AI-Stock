# UI Components

通用 UI 組件目錄，用於存放可重用的用戶界面組件。

## 組件列表

### LoadingIndicator
美觀的載入狀態指示器組件，提供右下角的載入提示。

**功能特點：**
- 雙層旋轉動畫效果
- 平滑的淡入淡出過渡
- 支援深色模式
- 可配置標題和副標題
- 可選的進度條顯示

**使用方式：**
```vue
<template>
  <LoadingIndicator
    :visible="loading"
    title="載入中"
    message="請稍候..."
    :showProgress="true"
    :progress="progress"
  />
</template>

<script setup>
import { LoadingIndicator } from '@/components/ui'
</script>
```

**Props：**
- `visible`: boolean - 控制顯示/隱藏
- `title`: string - 主標題（預設："載入中"）
- `message`: string - 副標題說明
- `showProgress`: boolean - 是否顯示進度條
- `progress`: number - 進度值（0-100）