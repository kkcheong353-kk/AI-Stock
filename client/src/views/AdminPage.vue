<template>
    <div class="p-4 max-w-7xl mx-auto">
        <div class="mb-6">
            <h1 class="text-3xl font-bold text-surface-900 dark:text-surface-0">管理</h1>
            <p class="text-surface-600 dark:text-surface-400 mt-2">系統管理與設定</p>
        </div>

        <Tabs v-model:value="activeTab">
            <TabList>
                <Tab value="stock">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-chart-line"></i>
                        <span>股票管理</span>
                    </div>
                </Tab>
                <Tab value="market">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-globe"></i>
                        <span>市場設定</span>
                    </div>
                </Tab>
                <Tab value="llm-api">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-android"></i>
                        <span>LLM API</span>
                    </div>
                </Tab>
                <Tab value="data-api">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-database"></i>
                        <span>Data API</span>
                    </div>
                </Tab>
                <Tab value="virtual-modes">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-clone"></i>
                        <span>虛擬模式</span>
                    </div>
                </Tab>
                <Tab value="analysis-params">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-cog"></i>
                        <span>分析參數</span>
                    </div>
                </Tab>
                <Tab value="data-cache">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-save"></i>
                        <span>數據與快取</span>
                    </div>
                </Tab>
            </TabList>
            <TabPanels>
                <TabPanel value="stock">
                    <StockManagement />
                </TabPanel>

                <TabPanel value="market">
                    <MarketSettings />
                </TabPanel>

                <TabPanel value="llm-api">
                    <LLMAPISettings />
                </TabPanel>

                <TabPanel value="data-api">
                    <DataAPISettings />
                </TabPanel>

                <TabPanel value="virtual-modes">
                    <VirtualModesSettings />
                </TabPanel>

                <TabPanel value="analysis-params">
                    <AnalysisParamsSettings />
                </TabPanel>

                <TabPanel value="data-cache">
                    <DataCacheSettings />
                </TabPanel>
            </TabPanels>
        </Tabs>
    </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';
import StockManagement from '@/components/admin/StockManagement.vue';
import MarketSettings from '@/components/admin/MarketSettings.vue';
import LLMAPISettings from '@/components/admin/LLMAPISettings.vue';
import DataAPISettings from '@/components/admin/DataAPISettings.vue';
import VirtualModesSettings from '@/components/admin/VirtualModesSettings.vue';
import AnalysisParamsSettings from '@/components/admin/AnalysisParamsSettings.vue';
import DataCacheSettings from '@/components/admin/DataCacheSettings.vue';

const route = useRoute();
const router = useRouter();

const validTabs = ['stock', 'market', 'llm-api', 'data-api', 'virtual-modes', 'analysis-params', 'data-cache'];
const activeTab = ref('stock');

// Sync from URL to Tab
const syncTabFromRoute = () => {
    const tab = route.params.tab as string;
    if (tab && validTabs.includes(tab)) {
        activeTab.value = tab;
    } else {
        // Default to stock if invalid or missing, and replace URL
        activeTab.value = 'stock';
        router.replace('/admin/stock');
    }
};

// Sync from Tab to URL
watch(activeTab, (newTab) => {
    if (newTab !== route.params.tab) {
        router.push(`/admin/${newTab}`);
    }
});

// Watch Route Changes (e.g. back button)
watch(() => route.params.tab, (newTab) => {
    if (newTab && newTab !== activeTab.value && validTabs.includes(newTab as string)) {
        activeTab.value = newTab as string;
    }
});

onMounted(() => {
    syncTabFromRoute();
});
</script>
