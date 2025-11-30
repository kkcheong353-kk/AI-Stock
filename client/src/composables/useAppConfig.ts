import { ref } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";
import type { IAppConfig, IApiKey } from "@/types/config";

export function useAppConfig() {
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    async function getConfig(): Promise<IAppConfig> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.get(API_ENDPOINTS.APP_CONFIG);
            return response.data.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function updateConfig(section: string, data: any): Promise<IAppConfig> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.put(API_ENDPOINTS.APP_CONFIG_SECTION(section), data);
            return response.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function getApiKeys(): Promise<IApiKey[]> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.get(API_ENDPOINTS.APP_CONFIG_API_KEYS);
            const data = response.data.data;
            return [...data.google, ...data.alphaVantage];
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function addApiKey(provider: string, key: string, notes?: string): Promise<IApiKey> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post(API_ENDPOINTS.APP_CONFIG_API_KEYS, { provider, key, notes });
            return response.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function updateApiKey(provider: string, key: string, isActive: boolean, notes?: string): Promise<IApiKey> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.put(API_ENDPOINTS.APP_CONFIG_API_KEYS, { provider, key, isActive, notes });
            return response.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function deleteApiKey(provider: string, key: string): Promise<void> {
        isLoading.value = true;
        error.value = null;
        try {
            await axiosInstance.delete(API_ENDPOINTS.APP_CONFIG_API_KEYS, {
                data: { provider, key },
            });
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function resetConfig(): Promise<IAppConfig> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post(API_ENDPOINTS.APP_CONFIG_RESET);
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
        getApiKeys,
        addApiKey,
        updateApiKey,
        deleteApiKey,
        resetConfig,
    };
}
