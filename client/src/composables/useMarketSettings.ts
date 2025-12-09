import { ref } from "vue";
import api from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";

export function useMarketSettings() {
    const loading = ref(false);
    const error = ref<string | null>(null);

    // Fetch Markets
    // GET /api/admin/markets -> { markets: [...] }
    async function fetchMarkets() {
        loading.value = true;
        error.value = null;
        try {
            const response = await api.get(API_ENDPOINTS.ADMIN_MARKETS);
            return response.data.markets;
        } catch (err: any) {
            error.value = err.response?.data?.error || err.message || "Failed to fetch markets";
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Update Markets
    // PUT /api/admin/markets -> { markets: [...] }
    async function updateMarkets(markets: any[]) {
        loading.value = true;
        error.value = null;
        try {
            const response = await api.put(API_ENDPOINTS.ADMIN_MARKETS, { markets });
            return response.data.markets;
        } catch (err: any) {
            error.value = err.response?.data?.error || err.message || "Failed to update markets";
            throw err;
        } finally {
            loading.value = false;
        }
    }

    return {
        loading,
        error,
        fetchMarkets,
        updateMarkets,
    };
}
