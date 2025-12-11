import { ref } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";
import type { IUserConfig } from "@/types/config";

export function useUserConfig() {
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    async function getConfig(): Promise<IUserConfig> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.get(API_ENDPOINTS.USER_CONFIG);
            return response.data.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function updateConfig(data: Partial<IUserConfig>): Promise<IUserConfig> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.put(API_ENDPOINTS.USER_CONFIG, data);
            return response.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    return {
        isLoading,
        error,
        getConfig,
        updateConfig,
    };
}
