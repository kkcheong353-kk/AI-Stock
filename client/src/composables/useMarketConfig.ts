import { storeToRefs } from "pinia";
import { useMarketStore } from "@/stores/marketStore";
import { onMounted, computed } from "vue";

export function useMarketConfig() {
    const marketStore = useMarketStore();
    const { markets, enabledMarkets, loading, error } = storeToRefs(marketStore);

    // Auto-fetch on usage
    onMounted(() => {
        marketStore.fetchMarkets();
    });

    // Options for PrimeVue Select
    const marketOptions = computed(() => {
        // Add "ALL" option if needed, but usually handled by component logic
        return enabledMarkets.value.map((m) => ({
            label: m.name,
            value: m.code,
            severity: m.uiConfig?.severity || "info", // Extra data for custom templates
        }));
    });

    function getMarketLabel(code: string | null): string {
        if (!code) return "未指定";
        const market = marketStore.getMarketByCode(code);
        return market ? market.name : code;
    }

    function getMarketSeverity(code: string | null): string {
        if (!code) return "secondary";
        const market = marketStore.getMarketByCode(code);
        return market?.uiConfig?.severity || "secondary";
    }

    function getMarketValidation(code: string | null) {
        if (!code) return null;
        const market = marketStore.getMarketByCode(code);
        return market?.symbolConfig || null;
    }

    return {
        markets,
        enabledMarkets,
        loading,
        error,
        marketOptions,
        getMarketLabel,
        getMarketSeverity,
        getMarketValidation,
        fetchMarkets: marketStore.fetchMarkets,
    };
}
