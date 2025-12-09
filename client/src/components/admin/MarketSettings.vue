<template>
    <div class="market-settings">
        <div class="mb-4 flex justify-between items-center">
            <div>
                <h2 class="text-xl font-semibold">支援市場設定</h2>
                <p class="text-sm text-gray-600 dark:text-gray-400">管理系統支援的股票市場</p>
            </div>
            <Button label="新增市場" icon="pi pi-plus" @click="openAddDialog" />
        </div>

        <DataTable :value="markets" :loading="loading" stripedRows>
            <Column field="enabled" header="狀態" style="width: 80px">
                <template #body="{ data }">
                    <ToggleSwitch v-model="data.enabled" @change="handleToggle(data)" />
                </template>
            </Column>

            <Column field="code" header="代碼" style="width: 80px">
                <template #body="{ data }">
                    <Tag :value="data.code" severity="info" />
                </template>
            </Column>

            <Column field="name" header="名稱">
                <template #body="{ data }">
                    <div>
                        <div class="font-medium">{{ data.name }}</div>
                        <div class="text-sm text-gray-500">{{ data.nameEn }}</div>
                    </div>
                </template>
            </Column>

            <Column field="aliases" header="別名">
                <template #body="{ data }">
                    <Tag v-for="alias in data.aliases" :key="alias" :value="alias" class="mr-1" severity="secondary" />
                </template>
            </Column>

            <Column field="tradingHours" header="交易時間">
                <template #body="{ data }">
                    {{ data.tradingHours.open }} - {{ data.tradingHours.close }}
                    <div class="text-sm text-gray-500">{{ data.tradingHours.timezone }}</div>
                </template>
            </Column>

            <Column field="currency" header="貨幣" style="width: 80px">
                <template #body="{ data }">
                    <Tag :value="data.currency" severity="success" />
                </template>
            </Column>

            <Column field="exchanges" header="交易所">
                <template #body="{ data }">
                    {{ data.exchanges.join(', ') }}
                </template>
            </Column>

            <Column field="priority" header="優先順序" style="width: 100px">
                <template #body="{ data }">
                    <div class="flex items-center gap-2">
                        <Button icon="pi pi-arrow-up" text size="small" @click="movePriority(data, -1)"
                            :disabled="data.priority === 1" />
                        <span>{{ data.priority }}</span>
                        <Button icon="pi pi-arrow-down" text size="small" @click="movePriority(data, 1)"
                            :disabled="data.priority === markets.length" />
                    </div>
                </template>
            </Column>

            <Column header="操作" style="width: 120px">
                <template #body="{ data }">
                    <Button icon="pi pi-pencil" text @click="editMarket(data)" />
                    <Button icon="pi pi-trash" text severity="danger" @click="confirmDelete(data)" />
                </template>
            </Column>
        </DataTable>

        <!-- Dialog Placeholder for Phase 2.2 -->
        <Dialog v-model:visible="showEditDialog" :header="editMode === 'add' ? '新增市場' : '編輯市場'" modal
            :style="{ width: '600px' }">
            <div class="grid grid-cols-2 gap-4">
                <div class="col-span-2">
                    <label class="block mb-2">市場代碼 *</label>
                    <InputText v-model="editForm.code" :disabled="editMode === 'edit'" class="w-full" />
                </div>

                <div>
                    <label class="block mb-2">中文名稱 *</label>
                    <InputText v-model="editForm.name" class="w-full" />
                </div>

                <div>
                    <label class="block mb-2">英文名稱 *</label>
                    <InputText v-model="editForm.nameEn" class="w-full" />
                </div>

                <div class="col-span-2">
                    <label class="block mb-2">別名 (逗號分隔)</label>
                    <InputText v-model="aliasesInput" class="w-full" placeholder="例如: SHH, SZSE" />
                </div>

                <div>
                    <label class="block mb-2">開盤時間 *</label>
                    <InputText v-model="editForm.tradingHours.open" class="w-full" placeholder="09:30" />
                </div>

                <div>
                    <label class="block mb-2">收盤時間 *</label>
                    <InputText v-model="editForm.tradingHours.close" class="w-full" placeholder="16:00" />
                </div>

                <div class="col-span-2">
                    <label class="block mb-2">時區 *</label>
                    <Select v-model="editForm.tradingHours.timezone" :options="timezones" class="w-full" />
                </div>

                <div>
                    <label class="block mb-2">貨幣 *</label>
                    <InputText v-model="editForm.currency" class="w-full" placeholder="USD" />
                </div>

                <div>
                    <label class="block mb-2">交易所 (逗號分隔) *</label>
                    <InputText v-model="exchangesInput" class="w-full" placeholder="NASDAQ, NYSE" />
                </div>
            </div>

            <template #footer>
                <Button label="取消" text @click="showEditDialog = false" />
                <Button label="儲存" @click="saveMarket" />
            </template>
        </Dialog>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import { useToast } from 'primevue/usetoast'
import api from '@/utils/axiosInstance'

interface MarketConfig {
    code: string
    name: string
    nameEn: string
    enabled: boolean
    priority: number
    aliases: string[]
    tradingHours: {
        open: string
        close: string
        timezone: string
    }
    currency: string
    exchanges: string[]
}

const toast = useToast()
const loading = ref(false)
const markets = ref<MarketConfig[]>([])

// Edit Dialog State (Phase 2.2)
const showEditDialog = ref(false)
const editMode = ref<'add' | 'edit'>('add')
const editForm = ref<MarketConfig>({
    code: '',
    name: '',
    nameEn: '',
    enabled: true,
    priority: 1,
    aliases: [],
    tradingHours: { open: '09:30', close: '16:00', timezone: 'America/New_York' },
    currency: 'USD',
    exchanges: []
})
const aliasesInput = ref('')
const exchangesInput = ref('')

const timezones = [
    'America/New_York',
    'Asia/Hong_Kong',
    'Asia/Shanghai',
    'Asia/Taipei',
    'Asia/Tokyo',
    'Asia/Seoul',
    'Europe/London'
]

onMounted(async () => {
    await loadMarkets()
})

async function loadMarkets() {
    loading.value = true
    try {
        const response = await api.get('/api/admin/settings')
        markets.value = response.data.markets.sort((a: MarketConfig, b: MarketConfig) => a.priority - b.priority)
    } catch (error) {
        toast.add({ severity: 'error', summary: '錯誤', detail: '載入市場設定失敗', life: 3000 })
    } finally {
        loading.value = false
    }
}

async function handleToggle(market: MarketConfig) {
    try {
        // Optimistic update already happened on model, just save
        await api.put('/api/admin/settings/markets', { markets: markets.value })
        toast.add({ severity: 'success', summary: '成功', detail: `${market.name} 已${market.enabled ? '啟用' : '停用'}`, life: 3000 })
    } catch (error) {
        toast.add({ severity: 'error', summary: '錯誤', detail: '更新失敗', life: 3000 })
        market.enabled = !market.enabled // Revert
    }
}

async function movePriority(market: MarketConfig, direction: number) {
    const currentIndex = markets.value.findIndex(m => m.code === market.code)
    if (currentIndex === -1) return

    const targetIndex = currentIndex + direction

    if (targetIndex < 0 || targetIndex >= markets.value.length) return

    const currentMarket = markets.value[currentIndex]
    const targetMarket = markets.value[targetIndex]

    if (!currentMarket || !targetMarket) return

    // Swap priority numbers
    const temp = currentMarket.priority
    currentMarket.priority = targetMarket.priority
    targetMarket.priority = temp

    // Resort array
    markets.value.sort((a, b) => a.priority - b.priority)

    // Correct sequential priorities just in case
    markets.value.forEach((m, idx) => m.priority = idx + 1)

    // Save
    try {
        await api.put('/api/admin/settings/markets', { markets: markets.value })
        toast.add({ severity: 'success', summary: '成功', detail: '優先順序已更新', life: 3000 })
    } catch (error) {
        toast.add({ severity: 'error', summary: '錯誤', detail: '更新失敗', life: 3000 })
        await loadMarkets() // Reload
    }
}

function openAddDialog() {
    editMode.value = 'add';
    editForm.value = {
        code: '',
        name: '',
        nameEn: '',
        enabled: true,
        priority: markets.value.length + 1,
        aliases: [],
        tradingHours: { open: '09:30', close: '16:00', timezone: 'America/New_York' },
        currency: 'USD',
        exchanges: []
    };
    aliasesInput.value = '';
    exchangesInput.value = '';
    showEditDialog.value = true;
}

function editMarket(market: MarketConfig) {
    editMode.value = 'edit'
    // Deep copy to avoid direct mutation
    editForm.value = JSON.parse(JSON.stringify(market))
    aliasesInput.value = market.aliases.join(', ')
    exchangesInput.value = market.exchanges.join(', ')
    showEditDialog.value = true
}

function confirmDelete(market: MarketConfig) {
    // Check if delete is allowed (maybe restrict if used by stocks?)
    // For now just clientside restriction or warning
    // Ideally backend should block
    toast.add({ severity: 'warn', summary: '功能未開放', detail: '暫時無法刪除市場', life: 3000 })
}

async function saveMarket() {
    // Validation
    if (!editForm.value.code || !editForm.value.name) {
        toast.add({ severity: 'warn', summary: '警告', detail: '請填寫必填欄位', life: 3000 })
        return
    }

    // Parse arrays
    editForm.value.aliases = aliasesInput.value.split(',').map(s => s.trim()).filter(Boolean)
    editForm.value.exchanges = exchangesInput.value.split(',').map(s => s.trim()).filter(Boolean)

    try {
        if (editMode.value === 'add') {
            // Logic to add to list then save
            markets.value.push(editForm.value)
        } else {
            const index = markets.value.findIndex(m => m.code === editForm.value.code)
            if (index !== -1) {
                markets.value[index] = editForm.value
            }
        }

        // Ensure priorities are clean
        markets.value.forEach((m, idx) => m.priority = idx + 1)

        await api.put('/api/admin/settings/markets', { markets: markets.value })
        toast.add({ severity: 'success', summary: '成功', detail: '市場設定已儲存', life: 3000 })
        showEditDialog.value = false
        await loadMarkets()
    } catch (error) {
        toast.add({ severity: 'error', summary: '錯誤', detail: '儲存失敗', life: 3000 })
    }
}
</script>
