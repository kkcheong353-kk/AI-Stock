/**
 * 歷史查詢記錄狀態管理
 * 使用 Pinia 管理歷史查詢數據、載入狀態和錯誤處理
 */
import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";
import dayjs from "dayjs";

export interface RequestData {
    requestId: string;
    ticker: string;
    tradingDateStr: string;
    marketType: string;
    status: string;
    progress: number;
    createdAt: string | null;
    proposal?: string | null;
    riskLevel?: number | null;
    error?: string;
}

export const useHistoryStore = defineStore("history", () => {
    // 狀態
    const requests = ref<RequestData[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);

    // 計算屬性
    const completedRequests = computed(() => requests.value.filter((req) => req.status === "completed"));

    const pendingRequests = computed(() => requests.value.filter((req) => req.status === "pending" || req.status === "processing"));

    const failedRequests = computed(() => requests.value.filter((req) => req.status === "failed"));

    // 動作
    async function fetchRequests() {
        loading.value = true;
        error.value = null;

        try {
            // 調用真實的 API
            const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ANALYSIS_REQUESTS}`);
            if (!response.ok) throw new Error("Failed to fetch requests");

            const result = await response.json();
            if (!result.success) throw new Error(result.message || "獲取歷史記錄失敗");

            // 直接替換數據
            requests.value = result.data || [];
            console.log("載入歷史記錄，共", requests.value.length, "筆記錄");
        } catch (err) {
            error.value = err instanceof Error ? err.message : "載入歷史記錄失敗";
            console.error("Failed to fetch requests:", err);
        } finally {
            loading.value = false;
        }
    }

    async function reAnalyze(request: RequestData) {
        if (request.status === "processing") return;

        const reqIndex = requests.value.findIndex((r) => r.requestId === request.requestId);
        if (reqIndex === -1) return;

        try {
            // Update status to processing
            const targetRequest = requests.value[reqIndex];
            if (targetRequest) {
                targetRequest.status = "processing";
                targetRequest.progress = 0;
            }

            // Call retry API
            const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ANALYSIS_RETRY(request.requestId)}`, {
                method: "POST",
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || "Failed to re-analyze");
            }

            const result = await response.json();
            console.log("Retry started:", result);

            // Update local state with response data
            // The API returns { requestId, status, workflow, ... }
            if (requests.value[reqIndex]) {
                const updatedRequest = requests.value[reqIndex];
                if (updatedRequest) {
                    updatedRequest.status = result.status;
                    updatedRequest.progress = 0;
                    updatedRequest.error = undefined;
                    // We might want to update other fields if the API returns them,
                    // but for now status and error are the most important for immediate feedback.
                }
            }
        } catch (err) {
            // Update status to failed
            const failedRequest = requests.value[reqIndex];
            if (failedRequest) {
                failedRequest.status = "failed";
                failedRequest.progress = 0;
            }

            error.value = err instanceof Error ? err.message : "重新分析失敗";
            console.error("Failed to re-analyze:", err);
        }
    }

    function clearError() {
        error.value = null;
    }

    function reset() {
        requests.value = [];
        loading.value = false;
        error.value = null;
    }

    async function deleteRequest(requestId: string) {
        try {
            const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ANALYSIS_DELETE(requestId)}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || "Failed to delete request");
            }

            const result = await response.json();

            // 從本地狀態中移除該請求
            const index = requests.value.findIndex((r) => r.requestId === requestId);
            if (index !== -1) {
                requests.value.splice(index, 1);
            }

            console.log("Request deleted:", result);
            return result;
        } catch (err) {
            error.value = err instanceof Error ? err.message : "刪除失敗";
            console.error("Failed to delete request:", err);
            throw err;
        }
    }

    return {
        // 狀態
        requests,
        loading,
        error,

        // 計算屬性
        completedRequests,
        pendingRequests,
        failedRequests,

        // 動作
        fetchRequests,
        reAnalyze,
        deleteRequest,
        clearError,
        reset,
    };
});
