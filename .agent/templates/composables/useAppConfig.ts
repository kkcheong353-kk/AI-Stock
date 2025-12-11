import { ref } from "vue";
import api from "@/utils/axiosInstance";
import type { IAppConfig } from "@/types/IAppConfig";

// Adjust endpoint based on your router setup
const ENDPOINT = "/api/app-config";

export function useAppConfig() {
    const loading = ref(false);
    const error = ref<string | null>(null);
    const config = ref<IAppConfig | null>(null);

    async function fetchConfig() {
        loading.value = true;
        error.value = null;
        try {
            const response = await api.get(ENDPOINT);
            config.value = response.data.data;
            return config.value;
        } catch (err: any) {
            error.value = err.message || "Failed to load configuration";
            throw err;
        } finally {
            loading.value = false;
        }
    }

    // Generic Update Function
    async function updateConfig(updates: Partial<IAppConfig>) {
        loading.value = true;
        try {
            const response = await api.put(ENDPOINT, updates);
            config.value = response.data.data;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    }

    async function updateSystemSettings(updates: Partial<IAppConfig["system"]>) {
        loading.value = true;
        try {
            await api.put(`${ENDPOINT}/system`, updates);
            // Optimistic update or refetch
            if (config.value) config.value.system = { ...config.value.system, ...updates };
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
        updateConfig,
        updateSystemSettings,
    };
}
