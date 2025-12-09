import { defineStore } from "pinia";
import { ref, computed } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";
import type { MarketConfig } from "@/types/market";

export const useMarketStore = defineStore("market", () => {
    const markets = ref<MarketConfig[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);
    const lastFetched = ref<number>(0);
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

    const fetchMarkets = async (forceString = false) => {
        // Cache mechanism
        const now = Date.now();
        if (!forceString && markets.value.length > 0 && now - lastFetched.value < CACHE_TTL) {
            return;
        }

        loading.value = true;
        error.value = null;

        try {
            const response = await axiosInstance.get(API_ENDPOINTS.MARKET_SETTINGS);
            markets.value = response.data.markets;
            lastFetched.value = now;
        } catch (err: any) {
            console.error("Failed to fetch market configs:", err);
            error.value = err.message || "Failed to load market settings";
        } finally {
            loading.value = false;
        }
    };

    const enabledMarkets = computed(() => {
        return markets.value.filter((m) => m.enabled).sort((a, b) => a.priority - b.priority);
    });

    const getMarketByCode = (code: string | null) => {
        if (!code) return undefined;
        return markets.value.find((m) => m.code === code || m.aliases.includes(code));
    };

    return {
        markets,
        loading,
        error,
        fetchMarkets,
        enabledMarkets,
        getMarketByCode,
    };
});
