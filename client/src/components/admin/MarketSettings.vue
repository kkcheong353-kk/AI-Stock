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

        <!-- Edit Dialog -->
        <Dialog v-model:visible="showEditDialog" :header="editMode === 'add' ? '新增市場' : '編輯市場'" modal
            :style="{ width: '700px' }">

            <Tabs value="0">
                <TabList>
                    <Tab value="0"><i class="pi pi-info-circle mr-2"></i>基本資訊</Tab>
                    <Tab value="1"><i class="pi pi-clock mr-2"></i>交易時間</Tab>
                    <Tab value="2"><i class="pi pi-code mr-2"></i>代碼配置</Tab>
                    <Tab value="3"><i class="pi pi-palette mr-2"></i>UI 配置</Tab>
                </TabList>

                <TabPanels>
                    <!-- 基本資訊 Tab -->
                    <TabPanel value="0">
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
                                <label class="block mb-2">市場類別 *</label>
                                <Select v-model="editForm.category" :options="categories" optionLabel="label"
                                    optionValue="value" class="w-full" />
                            </div>

                            <div class="col-span-2">
                                <label class="block mb-2">別名 (逗號分隔)</label>
                                <InputText v-model="aliasesInput" class="w-full" placeholder="例如: SHH, SZSE" />
                            </div>

                            <div class="col-span-2">
                                <label class="block mb-2">交易所 (逗號分隔) *</label>
                                <InputText v-model="exchangesInput" class="w-full" placeholder="NASDAQ, NYSE" />
                            </div>

                            <div>
                                <label class="block mb-2">貨幣 *</label>
                                <InputText v-model="editForm.currency" class="w-full" placeholder="USD" />
                            </div>

                            <div>
                                <label class="block mb-2">圖示 URL</label>
                                <InputText v-model="editForm.icon" class="w-full" placeholder="https://..." />
                            </div>

                            <div class="col-span-2">
                                <label class="block mb-2">描述</label>
                                <Textarea v-model="editForm.description" rows="3" class="w-full" />
                            </div>
                        </div>
                    </TabPanel>

                    <!-- 交易時間 Tab -->
                    <TabPanel value="1">
                        <div class="grid grid-cols-2 gap-4">
                            <div class="col-span-2 mb-4">
                                <div class="flex items-center">
                                    <ToggleSwitch v-model="editForm.is24x7" inputId="is24x7" />
                                    <label for="is24x7" class="ml-2">24/7 交易 (無休市)</label>
                                </div>
                                <small class="text-gray-500 block mt-1">適用於加密貨幣或部分商品市場</small>
                            </div>

                            <div class="col-span-2">
                                <label class="block mb-2">時區 *</label>
                                <Select v-model="editForm.tradingHours.timezone" :options="timezones" class="w-full" />
                            </div>

                            <div :class="{ 'opacity-50 pointer-events-none': editForm.is24x7 }">
                                <label class="block mb-2">開盤時間 *</label>
                                <InputText v-model="editForm.tradingHours.open" class="w-full" placeholder="09:30" />
                            </div>

                            <div :class="{ 'opacity-50 pointer-events-none': editForm.is24x7 }">
                                <label class="block mb-2">收盤時間 *</label>
                                <InputText v-model="editForm.tradingHours.close" class="w-full" placeholder="16:00" />
                            </div>

                            <div :class="{ 'opacity-50 pointer-events-none': editForm.is24x7 }">
                                <label class="block mb-2">盤前開始 (可選)</label>
                                <InputText v-model="editForm.tradingHours.preMarketStart" class="w-full"
                                    placeholder="04:00" />
                            </div>

                            <div :class="{ 'opacity-50 pointer-events-none': editForm.is24x7 }">
                                <label class="block mb-2">盤後結束 (可選)</label>
                                <InputText v-model="editForm.tradingHours.postMarketEnd" class="w-full"
                                    placeholder="20:00" />
                            </div>
                        </div>
                    </TabPanel>

                    <!-- 代碼配置 Tab -->
                    <TabPanel value="2">
                        <div class="space-y-4">
                            <div>
                                <label class="block mb-2">代碼後綴</label>
                                <InputText v-model="editForm.symbolConfig.suffix" class="w-full"
                                    placeholder="例如: .HK" />
                                <small class="text-gray-500">搜尋時會自動附加此後綴</small>
                            </div>

                            <div>
                                <label class="block mb-2">驗證正則表達式 *</label>
                                <InputText v-model="editForm.symbolConfig.validationPattern" class="w-full font-mono"
                                    placeholder="^[\d]{4,5}$" />
                                <small class="text-gray-500">用於驗證使用者輸入的股票代碼格式</small>
                            </div>

                            <div>
                                <label class="block mb-2">驗證錯誤訊息 *</label>
                                <InputText v-model="editForm.symbolConfig.validationMessage" class="w-full"
                                    placeholder="請輸入 4-5 位數字" />
                            </div>

                            <div>
                                <label class="block mb-2">範例代碼 *</label>
                                <InputText v-model="editForm.symbolConfig.example" class="w-full" placeholder="00700" />
                            </div>
                        </div>
                    </TabPanel>

                    <!-- UI 配置 Tab -->
                    <TabPanel value="3">
                        <div class="grid grid-cols-1 gap-4">
                            <div>
                                <label class="block mb-2">標籤樣式 (Severity)</label>
                                <Select v-model="editForm.uiConfig.severity" :options="severities" optionLabel="label"
                                    optionValue="value" class="w-full" />

                                <div class="mt-4">
                                    <label class="block mb-2">預覽</label>
                                    <Tag :value="editForm.code || 'CODE'"
                                        :severity="editForm.uiConfig.severity as any" />
                                </div>
                            </div>

                            <div>
                                <label class="block mb-2">自訂顏色 (可選)</label>
                                <div class="flex items-center gap-4">
                                    <ColorPicker v-model="editForm.uiConfig.color" />
                                    <span>#{{ editForm.uiConfig.color }}</span>
                                </div>
                                <small class="text-gray-500">若設定此顏色將覆蓋 Severity 樣式</small>
                            </div>
                        </div>
                    </TabPanel>
                </TabPanels>
            </Tabs>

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
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import ColorPicker from 'primevue/colorpicker'
import Textarea from 'primevue/textarea'
import InputNumber from 'primevue/inputnumber'
import { useToast } from '@/composables/useToast'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMarketSettings } from '@/composables/useMarketSettings'

interface MarketConfig {
    code: string
    name: string
    nameEn: string
    enabled: boolean
    priority: number
    aliases: string[]
    description?: string
    icon?: string
    category: 'stock' | 'commodity' | 'crypto'
    is24x7: boolean
    tradingHours: {
        open: string
        close: string
        timezone: string
        preMarketStart?: string
        postMarketEnd?: string
    }
    currency: string
    exchanges: string[]
    symbolConfig: {
        suffix: string
        validationPattern: string
        validationMessage: string
        example: string
    }
    uiConfig: {
        severity: string
        color?: string
    }
}

const toast = useToast()
const { handleError } = useErrorHandler()
const { fetchMarkets, updateMarkets, loading: apiLoading } = useMarketSettings()

const loading = ref(false)
const markets = ref<MarketConfig[]>([])

// Edit Dialog State
const showEditDialog = ref(false)
const editMode = ref<'add' | 'edit'>('add')
const editForm = ref<MarketConfig>({
    code: '',
    name: '',
    nameEn: '',
    enabled: true,
    priority: 1,
    aliases: [],
    description: '',
    icon: '',
    category: 'stock',
    is24x7: false,
    tradingHours: {
        open: '09:30',
        close: '16:00',
        timezone: 'America/New_York',
        preMarketStart: '',
        postMarketEnd: ''
    },
    currency: 'USD',
    exchanges: [],
    symbolConfig: {
        suffix: '',
        validationPattern: '',
        validationMessage: '',
        example: ''
    },
    uiConfig: {
        severity: 'secondary',
        color: ''
    }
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
    'Europe/London',
    'UTC'
]

const categories = [
    { label: '股票', value: 'stock' },
    { label: '商品', value: 'commodity' },
    { label: '加密貨幣', value: 'crypto' }
]

const severities = [
    { label: 'Success (綠色)', value: 'success' },
    { label: 'Info (藍色)', value: 'info' },
    { label: 'Warn (黃色)', value: 'warn' },
    { label: 'Danger (紅色)', value: 'danger' },
    { label: 'Secondary (灰色)', value: 'secondary' },
    { label: 'Contrast (黑白)', value: 'contrast' }
]

onMounted(async () => {
    await loadMarkets()
})

async function loadMarkets() {
    loading.value = true
    try {
        const data = await fetchMarkets()
        markets.value = data.sort((a: MarketConfig, b: MarketConfig) => a.priority - b.priority)
    } catch (error) {
        handleError(error, { defaultTitle: '無法載入市場設定' })
    } finally {
        loading.value = false
    }
}

async function handleToggle(market: MarketConfig) {
    try {
        await updateMarkets(markets.value)
        toast.add({ severity: 'success', summary: '成功', detail: `${market.name} 已${market.enabled ? '啟用' : '停用'}`, life: 2000 })
    } catch (error) {
        handleError(error, { defaultTitle: '狀態更新失敗' })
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
        await updateMarkets(markets.value)
        toast.add({ severity: 'success', summary: '成功', detail: '優先順序已更新', life: 2000 })
    } catch (error) {
        handleError(error, { defaultTitle: '無法儲存優先順序' })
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
        description: '',
        icon: '',
        category: 'stock',
        is24x7: false,
        tradingHours: {
            open: '09:30',
            close: '16:00',
            timezone: 'America/New_York',
            preMarketStart: '',
            postMarketEnd: ''
        },
        currency: 'USD',
        exchanges: [],
        symbolConfig: {
            suffix: '',
            validationPattern: '',
            validationMessage: '',
            example: ''
        },
        uiConfig: {
            severity: 'secondary',
            color: ''
        }
    };
    aliasesInput.value = '';
    exchangesInput.value = '';
    showEditDialog.value = true;
}

function editMarket(market: MarketConfig) {
    editMode.value = 'edit'
    // Deep copy and merge with defaults to ensure all fields exist
    const defaults = {
        description: '',
        icon: '',
        category: 'stock',
        is24x7: false,
        tradingHours: {
            open: '09:30',
            close: '16:00',
            timezone: 'America/New_York',
            preMarketStart: '',
            postMarketEnd: ''
        },
        symbolConfig: {
            suffix: '',
            validationPattern: '',
            validationMessage: '',
            example: ''
        },
        uiConfig: {
            severity: 'secondary',
            color: ''
        }
    }

    // Merge existing market data with defaults
    // Note: Nested objects need careful merging
    const merged = {
        ...defaults,
        ...JSON.parse(JSON.stringify(market)),
        tradingHours: { ...defaults.tradingHours, ...market.tradingHours },
        symbolConfig: { ...defaults.symbolConfig, ...(market.symbolConfig || {}) },
        uiConfig: { ...defaults.uiConfig, ...(market.uiConfig || {}) }
    }

    editForm.value = merged as MarketConfig
    aliasesInput.value = market.aliases.join(', ')
    exchangesInput.value = market.exchanges.join(', ')
    showEditDialog.value = true
}

function confirmDelete(market: MarketConfig) {
    toast.add({ severity: 'warning', summary: '功能未開放', detail: '暫時無法刪除市場', life: 3000 })
}

async function saveMarket() {
    // Validation
    if (!editForm.value.code || !editForm.value.name) {
        toast.add({ severity: 'warning', summary: '警告', detail: '請填寫必填欄位', life: 3000 })
        return
    }

    // Parse arrays
    editForm.value.aliases = aliasesInput.value.split(',').map(s => s.trim()).filter(Boolean)
    editForm.value.exchanges = exchangesInput.value.split(',').map(s => s.trim()).filter(Boolean)

    // Ensure numeric fields are numbers if needed (priority is handled by list order usually) but editForm.priority exists
    // Clean up empty optional fields if necessary, or just send empty strings

    try {
        if (editMode.value === 'add') {
            markets.value.push(editForm.value)
        } else {
            const index = markets.value.findIndex(m => m.code === editForm.value.code)
            if (index !== -1) {
                markets.value[index] = editForm.value
            }
        }

        // Ensure priorities are clean
        markets.value.forEach((m, idx) => m.priority = idx + 1)

        await updateMarkets(markets.value)
        toast.add({ severity: 'success', summary: '成功', detail: '市場設定已儲存', life: 3000 })
        showEditDialog.value = false
        await loadMarkets()
    } catch (error) {
        handleError(error, { defaultTitle: '儲存失敗' })
    }
}
</script>
