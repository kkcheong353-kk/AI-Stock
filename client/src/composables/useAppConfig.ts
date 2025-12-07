import { ref } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";
import type { IAppConfig, ILLMApiKeyConfig, IDataApiKeyConfig } from "@/types/config";

// Interface for Add API Key
export interface IAddApiKeyParams {
    keyType: "llm" | "data";
    provider: string;
    key: string;
    notes?: string;
    // LLM specific
    model?: string;
    roles?: string[];
    llmConfig?: any;
    dailyLimit?: number;
}

// Interface for Update API Key
export interface IUpdateApiKeyParams {
    keyId: string;
    keyType?: "llm" | "data";
    isActive?: boolean;
    dailyLimit?: number;
    notes?: string;
    // LLM specific
    model?: string;
    roles?: string[];
    llmConfig?: any;
}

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

    async function getApiKeys(): Promise<{ llm: ILLMApiKeyConfig[]; data: IDataApiKeyConfig[] }> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.get(API_ENDPOINTS.APP_CONFIG_API_KEYS);
            return response.data.data; // { llm: [], data: [] }
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function addApiKey(params: IAddApiKeyParams): Promise<void> {
        isLoading.value = true;
        error.value = null;
        try {
            await axiosInstance.post(API_ENDPOINTS.APP_CONFIG_API_KEYS, params);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function updateApiKey(params: IUpdateApiKeyParams): Promise<void> {
        isLoading.value = true;
        error.value = null;
        try {
            await axiosInstance.put(API_ENDPOINTS.APP_CONFIG_API_KEYS, params);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function deleteApiKey(keyId: string, keyType?: "llm" | "data"): Promise<void> {
        isLoading.value = true;
        error.value = null;
        try {
            await axiosInstance.delete(API_ENDPOINTS.APP_CONFIG_API_KEYS, {
                data: { keyId, keyType },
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
