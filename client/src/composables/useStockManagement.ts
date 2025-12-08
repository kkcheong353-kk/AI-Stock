import { ref } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";
import { type Stock } from "@/types/stock";

export interface StockFilter {
    page?: number;
    limit?: number;
    search?: string;
    market?: string;
    isActive?: boolean | string;
}

export interface StockListResponse {
    stocks: Stock[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        pages: number;
    };
}

export function useStockManagement() {
    const loading = ref(false);
    const error = ref<string | null>(null);

    // List stocks with pagination and filtering
    const fetchStocks = async (filter: StockFilter): Promise<StockListResponse> => {
        loading.value = true;
        error.value = null;
        try {
            const params = { ...filter };
            const response = await axiosInstance.get(API_ENDPOINTS.STOCK_MANAGEMENT, { params });

            if (response.data.success) {
                return response.data.data;
            } else {
                throw new Error(response.data.error || "Failed to fetch stocks");
            }
        } catch (err: any) {
            const msg = err.response?.data?.error || err.message || "Failed to fetch stocks";
            error.value = msg;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    // Create a new stock
    const createStock = async (stockData: Partial<Stock>): Promise<Stock> => {
        loading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post(API_ENDPOINTS.STOCK_MANAGEMENT, stockData);
            if (response.data.success) {
                return response.data.data;
            } else {
                throw new Error(response.data.error || "Failed to create stock");
            }
        } catch (err: any) {
            const msg = err.response?.data?.error || err.message || "Failed to create stock";
            error.value = msg;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    // Update an existing stock
    const updateStock = async (id: string, updateData: Partial<Stock>): Promise<Stock> => {
        loading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.put(API_ENDPOINTS.STOCK_MANAGEMENT_DETAIL(id), updateData);
            if (response.data.success) {
                return response.data.data;
            } else {
                throw new Error(response.data.error || "Failed to update stock");
            }
        } catch (err: any) {
            const msg = err.response?.data?.error || err.message || "Failed to update stock";
            error.value = msg;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    // Delete a stock
    const deleteStock = async (id: string): Promise<void> => {
        loading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.delete(API_ENDPOINTS.STOCK_MANAGEMENT_DETAIL(id));
            if (!response.data.success) {
                throw new Error(response.data.error || "Failed to delete stock");
            }
        } catch (err: any) {
            const msg = err.response?.data?.error || err.message || "Failed to delete stock";
            error.value = msg;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    return {
        loading,
        error,
        fetchStocks,
        createStock,
        updateStock,
        deleteStock,
    };
}
