import { ref } from "vue";
import api from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";
import type { IAppConfig } from "@/types/config";

export function useAppConfig() {
    const loading = ref(false);
    const error = ref<string | null>(null);
    const config = ref<IAppConfig | null>(null);

    // 獲取完整設定
    async function fetchConfig() {
        loading.value = true;
        error.value = null;
        try {
            const response = await api.get(API_ENDPOINTS.APP_CONFIG);
            config.value = response.data.data;
            return config.value;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // 獲取 API Keys (masked)
    async function fetchAPIKeys() {
        // Note: fetchAPIKeys doesn't typically set 'loading' in global state if component handles it locally, but consistency is good.
        // However, existing usage in components often handles its own loading.
        // I will follow standard: set internal state but still return data.
        try {
            const response = await api.get(API_ENDPOINTS.APP_CONFIG_API_KEYS);
            return response.data.data; // { llm: [], data: [] }
        } catch (err: any) {
            throw err;
        }
    }

    // LLM API Keys
    async function addLLMKey(data: any) {
        try {
            await api.post(API_ENDPOINTS.APP_CONFIG_API_KEYS, {
                keyType: "llm",
                ...data,
            });
        } catch (err: any) {
            throw err;
        }
    }

    async function updateAPIKey(keyId: string, keyType: "llm" | "data", data: any) {
        try {
            await api.put(API_ENDPOINTS.APP_CONFIG_API_KEYS, {
                keyId,
                keyType,
                ...data,
            });
        } catch (err: any) {
            throw err;
        }
    }

    async function deleteAPIKey(keyId: string, keyType: "llm" | "data") {
        try {
            await api.delete(API_ENDPOINTS.APP_CONFIG_API_KEYS, {
                data: { keyId, keyType },
            });
        } catch (err: any) {
            throw err;
        }
    }

    // Virtual Modes
    async function updateVirtualModes(modes: any) {
        loading.value = true;
        error.value = null;
        try {
            await api.put(API_ENDPOINTS.APP_CONFIG_VIRTUAL_MODES, modes);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Analysis Params
    async function updateAnalysisParams(params: any) {
        loading.value = true;
        error.value = null;
        try {
            await api.put(API_ENDPOINTS.APP_CONFIG_ANALYSIS_PARAMS, params);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Data Formats
    async function updateDataFormats(formats: any) {
        loading.value = true;
        error.value = null;
        try {
            await api.put(API_ENDPOINTS.APP_CONFIG_DATA_FORMATS, formats);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Data Lookback
    async function updateDataLookback(lookback: any) {
        loading.value = true;
        error.value = null;
        try {
            await api.put(API_ENDPOINTS.APP_CONFIG_DATA_LOOKBACK, lookback);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Cache Settings
    async function updateCacheSettings(settings: any) {
        loading.value = true;
        error.value = null;
        try {
            await api.put(API_ENDPOINTS.APP_CONFIG_CACHE_SETTINGS, settings);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Reset
    async function resetToDefaults() {
        loading.value = true;
        error.value = null;
        try {
            await api.post(API_ENDPOINTS.APP_CONFIG_RESET);
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    return {
        loading,
        error,
        config,
        fetchConfig,
        fetchAPIKeys,
        addLLMKey,
        updateAPIKey,
        deleteAPIKey,
        updateVirtualModes,
        updateAnalysisParams,
        updateDataFormats,
        updateDataLookback,
        updateCacheSettings,
        resetToDefaults,
    };
}
