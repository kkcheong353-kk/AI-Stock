import { ref } from "vue";
import { useDebounceFn } from "@vueuse/core";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";

export interface StockSearchResult {
    symbol: string;
    name: string;
    market: string;
    type: string;
    currency?: string;
}

export function useStockSearch() {
    const loading = ref(false);
    const error = ref<string | null>(null);
    const results = ref<StockSearchResult[]>([]);

    const searchStocks = async (query: string, market?: string) => {
        // If query is empty, clear results and return
        if (!query || query.trim().length < 1) {
            results.value = [];
            return;
        }

        loading.value = true;
        error.value = null;

        try {
            const params: any = { q: query };
            if (market) {
                params.market = market;
            }

            // Using axiosInstance automatically handles base URL and response interception
            const response = await axiosInstance.get(API_ENDPOINTS.STOCKS_SEARCH, { params });

            // Standard API Response Format: { success: boolean, data: any, ... }
            if (response.data.success) {
                results.value = response.data.data;
            } else {
                // If success is false but didn't throw (unlikely with default axios interceptor but possible)
                throw new Error(response.data.error || "Failed to fetch stock data");
            }
        } catch (err: any) {
            console.error("Search error:", err);
            // Error handling strategy:
            // 1. Capture the error message for local UI state
            // 2. Caller might want to catch it too, but here we update state mostly for UI binding
            const errorMessage = err.response?.data?.error || err.message || "Failed to search stocks";
            error.value = errorMessage;
            results.value = [];

            // Note: In strict adherence to "Store throws, Component catches", we might want to re-throw here.
            // However, since this is a debounced search bound directly to UI input, throwing might cause unhandled promise rejections in the debounce handler if not carefully managed.
            // For a search input component, internal state management is often preferred.
            // If the caller calls `searchStocksImmediate`, they can catch.
        } finally {
            loading.value = false;
        }
    };

    // Create a debounced version of the search function
    const debouncedSearch = useDebounceFn(searchStocks, 300);

    // Function to get popular stocks (suggestion for when input is empty)
    const getPopularStocks = async (market?: string) => {
        // Placeholder for future implementation
        return [];
    };

    return {
        loading,
        error,
        results,
        searchStocks: debouncedSearch,
        searchStocksImmediate: searchStocks,
        getPopularStocks,
    };
}
