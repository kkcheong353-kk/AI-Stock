<template>
    <Dialog :visible="visible" :header="isEdit ? '編輯股票' : '新增股票'" :modal="true" :style="{ width: '500px' }"
        @update:visible="$emit('update:visible', $event)">
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <label for="symbol">代碼 (Symbol)</label>
                <InputText id="symbol" v-model="form.symbol" :disabled="isEdit" />
            </div>

            <div class="flex flex-col gap-2">
                <label for="name">名稱 (Name)</label>
                <InputText id="name" v-model="form.name" />
            </div>

            <div class="flex flex-col gap-2">
                <label for="market">市場 (Market)</label>
                <Select id="market" v-model="form.market" :options="markets" optionLabel="label" optionValue="value"
                    editable />
            </div>

            <div class="flex flex-col gap-2">
                <label for="type">類型 (Type)</label>
                <Select id="type" v-model="form.type" :options="types" optionLabel="label" optionValue="value"
                    editable />
            </div>

            <div class="flex flex-col gap-2">
                <label for="currency">貨幣 (Currency)</label>
                <InputText id="currency" v-model="form.currency" />
            </div>

            <div class="flex flex-col gap-2">
                <label for="isActive">狀態 (Status)</label>
                <div class="flex items-center gap-2">
                    <ToggleSwitch id="isActive" v-model="form.isActive" />
                    <span :class="form.isActive ? 'text-green-600' : 'text-gray-500'">
                        {{ form.isActive ? 'Active' : 'Inactive' }}
                    </span>
                </div>
            </div>
        </div>

        <template #footer>
            <Button label="取消" icon="pi pi-times" text @click="close" />
            <Button label="儲存" icon="pi pi-check" :loading="loading" @click="save" />
        </template>
    </Dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from "vue";
import type { Stock } from "@/types/stock";
import Dialog from "primevue/dialog";
import InputText from "primevue/inputtext";
import Button from "primevue/button";
import Select from "primevue/select";
import ToggleSwitch from "primevue/toggleswitch";

const props = defineProps<{
    visible: boolean;
    stock?: Stock | null;
    loading: boolean;
}>();

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "save", stock: Partial<Stock>): void;
}>();

const isEdit = computed(() => !!props.stock);

const form = ref<Partial<Stock>>({
    symbol: "",
    name: "",
    market: "US",
    type: "equity",
    currency: "USD",
    isActive: true,
});

const markets = [
    { label: "US (美國)", value: "US" },
    { label: "HK (香港)", value: "HK" },
    { label: "CN (中國)", value: "CN" },
    { label: "SHH (上海)", value: "SHH" },
    { label: "TW (台灣)", value: "TW" },
    { label: "JP (日本)", value: "JP" },
    { label: "KR (韓國)", value: "KR" },
];

const types = [
    { label: "stock (股票)", value: "stock" },
    { label: "equity (股票)", value: "equity" },
    { label: "etf (ETF)", value: "etf" },
    { label: "index (指數)", value: "index" },
    { label: "future (期貨)", value: "future" },
    { label: "fund (基金)", value: "fund" },
]

watch(
    () => props.stock,
    (newVal) => {
        if (newVal) {
            form.value = { ...newVal };
        } else {
            form.value = {
                symbol: "",
                name: "",
                market: "US",
                type: "equity",
                currency: "USD",
                isActive: true,
            };
        }
    },
    { immediate: true }
);

function close() {
    emit("update:visible", false);
}

function save() {
    emit("save", form.value);
}
</script>
