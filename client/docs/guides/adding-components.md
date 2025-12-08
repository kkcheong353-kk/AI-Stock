# 新增組件

## 步驟

### 1. 建立組件檔案

```vue
<!-- client/src/components/ui/MyComponent.vue -->
<template>
    <div>
        <!-- 組件內容 -->
    </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

// Props
interface Props {
    title: string;
}

const props = defineProps<Props>();

// Emits
interface Emits {
    (e: "click", value: string): void;
}

const emit = defineEmits<Emits>();
</script>

<style scoped>
/* 樣式 */
</style>
```

### 2. 使用組件

```vue
<template>
    <MyComponent title="Hello" @click="handleClick" />
</template>

<script setup lang="ts">
import MyComponent from "@/components/ui/MyComponent.vue";

const handleClick = (value: string) => {
    console.log(value);
};
</script>
```

相關文檔: [編碼規範](./coding-standards.md), [UI 組件](../components/ui-components.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
