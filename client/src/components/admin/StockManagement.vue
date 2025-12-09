<template>
    <div>
        <div class="mb-4 flex justify-between items-center">
            <div>
                <h2 class="text-xl font-semibold">股票管理</h2>
                <p class="text-sm text-gray-600 dark:text-gray-400">管理系統中的所有股票資料</p>
            </div>
            <Button label="新增股票" icon="pi pi-plus" @click="openCreateDialog" />
        </div>

        <!-- Filters -->
        <div class="flex gap-4 mb-4 flex-wrap">
            <span class="p-input-icon-left">
                <InputText v-model="filter.search" name="stock_s_q" placeholder="搜尋代碼或名稱..." autocomplete="off" readonly
                    onfocus="this.removeAttribute('readonly')" @keydown.enter="loadStocks" />
            </span>
            <Select v-model="filter.market" :options="markets" optionLabel="label" optionValue="value"
                placeholder="所有市場" showClear class="w-40" @change="loadStocks" />
            <Select v-model="filter.isActive" :options="statusOptions" optionLabel="label" optionValue="value"
                placeholder="所有狀態" showClear class="w-40" @change="loadStocks" />
            <Button icon="pi pi-search" @click="loadStocks" />
        </div>

        <!-- Data Table -->
        <DataTable :value="stocks" lazy :totalRecords="totalRecords" :rows="filter.limit" @page="onPage" paginator
            :rowsPerPageOptions="[10, 20, 50]" tableStyle="min-width: 50rem" stripedRows>

            <template #empty>
                <div class="text-center py-8">
                    <div v-if="loading">
                        <i class="pi pi-spin pi-spinner text-4xl text-blue-500 mb-4"></i>
                        <p class="text-gray-600 dark:text-gray-400">載入股票資料中...</p>
                    </div>
                    <div v-else>
                        <i class="pi pi-inbox text-4xl text-gray-400 mb-4"></i>
                        <p class="text-gray-600 dark:text-gray-400">尚無股票資料</p>
                    </div>
                </div>
            </template>

            <Column field="symbol" header="代碼" sortable></Column>
            <Column field="name" header="名稱"></Column>
            <Column field="market" header="市場"></Column>
            <Column field="type" header="類型"></Column>
            <Column header="狀態">
                <template #body="slotProps">
                    <Tag :value="slotProps.data.isActive ? 'Active' : 'Inactive'"
                        :severity="slotProps.data.isActive ? 'success' : 'secondary'" />
                </template>
            </Column>
            <Column field="updatedAt" header="更新時間">
                <template #body="slotProps">
                    {{ new Date(slotProps.data.updatedAt).toLocaleDateString() }}
                </template>
            </Column>
            <Column header="操作" :exportable="false" style="min-width: 8rem">
                <template #body="slotProps">
                    <Button icon="pi pi-pencil" outlined rounded class="mr-2" @click="editStock(slotProps.data)" />
                    <Button icon="pi pi-trash" outlined rounded severity="danger"
                        @click="confirmDelete(slotProps.data)" />
                </template>
            </Column>
        </DataTable>

        <!-- Edit Dialog -->
        <StockEditDialog v-model:visible="dialogVisible" :stock="selectedStock" :loading="actionLoading"
            @save="handleSave" />

        <!-- Loading Indicator -->
        <LoadingIndicator :visible="loading" title="載入股票列表" message="正在獲取股票資料..." />
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { useStockManagement, type StockFilter } from "@/composables/useStockManagement";
import { useErrorHandler } from "@/composables/useErrorHandler";
import { useConfirm } from "primevue/useconfirm";
import { useToast } from "primevue/usetoast";
import type { Stock } from "@/types/stock";
import StockEditDialog from "@/components/admin/StockEditDialog.vue";
import { LoadingIndicator } from "@/components/ui";

// PrimeVue Components
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Select from "primevue/select";
import Tag from "primevue/tag";

const { fetchStocks, createStock, updateStock, deleteStock, loading } = useStockManagement();
const { handleError } = useErrorHandler();
const confirm = useConfirm();
const toast = useToast();

// State
const stocks = ref<Stock[]>([]);
const totalRecords = ref(0);
const dialogVisible = ref(false);
const actionLoading = ref(false);
const selectedStock = ref<Stock | null>(null);

const filter = reactive<StockFilter>({
    page: 1,
    limit: 20,
    search: "",
    market: undefined,
    isActive: undefined,
});

const markets = [
    { label: "US", value: "US" },
    { label: "HK", value: "HK" },
    { label: "CN", value: "CN" },
];

const statusOptions = [
    { label: "Active", value: true },
    { label: "Inactive", value: false },
]

// Methods
const loadStocks = async () => {
    try {
        const res = await fetchStocks({
            page: filter.page,
            limit: filter.limit,
            search: filter.search,
            market: filter.market,
            isActive: filter.isActive
        });
        stocks.value = res.stocks;
        totalRecords.value = res.pagination.total;
    } catch (err) {
        handleError(err, { defaultTitle: "無法載入股票列表" });
    }
};

const onPage = (event: any) => {
    filter.page = event.page + 1;
    filter.limit = event.rows;
    loadStocks();
};

const openCreateDialog = () => {
    selectedStock.value = null;
    dialogVisible.value = true;
};

const editStock = (stock: Stock) => {
    selectedStock.value = stock;
    dialogVisible.value = true;
};

const handleSave = async (stockData: Partial<Stock>) => {
    actionLoading.value = true;
    try {
        if (selectedStock.value) {
            // Update
            await updateStock(selectedStock.value._id, stockData);
            toast.add({ severity: "success", summary: "成功", detail: "股票已更新", life: 3000 });
        } else {
            // Create
            await createStock(stockData);
            toast.add({ severity: "success", summary: "成功", detail: "股票已新增", life: 3000 });
        }
        dialogVisible.value = false;
        loadStocks();
    } catch (err) {
        handleError(err, { defaultTitle: selectedStock.value ? "更新失敗" : "新增失敗" });
    } finally {
        actionLoading.value = false;
    }
};

const confirmDelete = (stock: Stock) => {
    confirm.require({
        message: `確定要刪除 ${stock.symbol} (${stock.name}) 嗎？`,
        header: "確認刪除",
        icon: "pi pi-exclamation-triangle",
        acceptClass: "p-button-danger",
        accept: async () => {
            try {
                await deleteStock(stock._id);
                toast.add({ severity: "success", summary: "成功", detail: "股票已刪除", life: 3000 });
                loadStocks();
            } catch (err) {
                handleError(err, { defaultTitle: "刪除失敗" });
            }
        },
    });
};

onMounted(() => {
    loadStocks();
});
</script>
