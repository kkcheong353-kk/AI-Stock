/**
 * 歷史查詢記錄狀態管理
 * 使用 Pinia 管理歷史查詢數據、載入狀態和錯誤處理
 */
import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";
import axiosInstance from "@/utils/axiosInstance";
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
            const response = await axiosInstance.get(API_ENDPOINTS.ANALYSIS_REQUESTS);
            const result = response.data;

            if (!result.success) throw new Error(result.message || "獲取歷史記錄失敗");

            // 直接替換數據
            requests.value = result.data || [];
            console.log("載入歷史記錄，共", requests.value.length, "筆記錄");
        } catch (err: any) {
            error.value = err.response?.data?.error || err.message || "載入歷史記錄失敗";
            console.error("Failed to fetch requests:", err);
            throw err; // Re-throw for component handling
        } finally {
            loading.value = false;
        }
    }

    // SSE Actions
    function setRequests(newRequests: RequestData[]) {
        requests.value = newRequests;
        loading.value = false;
    }

    function updateRequest(update: Partial<RequestData> & { requestId: string }) {
        const index = requests.value.findIndex((r) => r.requestId === update.requestId);

        if (index !== -1) {
            // Update existing request
            const existing = requests.value[index];
            if (!existing) return;

            requests.value[index] = {
                ...existing,
                ...update,
                // Ensure proper null handling for optionals
                proposal: update.proposal !== undefined ? update.proposal : existing.proposal,
                riskLevel: update.riskLevel !== undefined ? update.riskLevel : existing.riskLevel,
            } as RequestData;
        } else {
            // New request - logic to determine where to insert (usually top)
            // But ideally we should fetch full request info or trust the update contains enough
            // For now, if it's a "start" event (implied if not found but has data), we could add it
            // heuristic: if update has ticker and marketType, it might be a new request
            if (update.ticker && update.marketType) {
                requests.value.unshift(update as RequestData);
            }
        }
    }

    async function reAnalyze(request: RequestData) {
        // 防止重複觸發
        if (request.status === "processing") return;

        // 查找本地陣列中的索引（可能不存在，例如在 DetailPage）
        const reqIndex = requests.value.findIndex((r) => r.requestId === request.requestId);

        try {
            // 如果在本地陣列中，先樂觀更新 UI 狀態
            if (reqIndex !== -1) {
                const targetRequest = requests.value[reqIndex];
                if (targetRequest) {
                    targetRequest.status = "processing";
                    targetRequest.progress = 0;
                }
            }

            // 呼叫 API（核心業務邏輯，不依賴本地狀態）
            const response = await axiosInstance.post(API_ENDPOINTS.ANALYSIS_RETRY(request.requestId));
            const result = response.data;

            console.log("Retry started:", result);

            // 如果在本地陣列中，更新狀態
            if (reqIndex !== -1 && requests.value[reqIndex]) {
                const updatedRequest = requests.value[reqIndex];
                if (updatedRequest) {
                    updatedRequest.status = result.data.status;
                    updatedRequest.progress = 0;
                    updatedRequest.error = undefined;
                }
            }
        } catch (err: any) {
            // 如果在本地陣列中，更新失敗狀態
            if (reqIndex !== -1) {
                const failedRequest = requests.value[reqIndex];
                if (failedRequest) {
                    failedRequest.status = "failed";
                    failedRequest.progress = 0;
                }
            }

            const errorMessage = err.response?.data?.error || err.message || "重新分析失敗";
            console.error("Failed to re-analyze:", err);
            throw new Error(errorMessage); // 重新拋出錯誤，讓呼叫者可以處理（例如顯示 Toast）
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
            const response = await axiosInstance.delete(API_ENDPOINTS.ANALYSIS_DELETE(requestId));
            const result = response.data;

            // 從本地狀態中移除該請求
            const index = requests.value.findIndex((r) => r.requestId === requestId);
            if (index !== -1) {
                requests.value.splice(index, 1);
            }

            console.log("Request deleted:", result);
            return result;
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.message || "刪除失敗";
            console.error("Failed to delete request:", err);
            throw new Error(errorMessage);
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
        setRequests,
        updateRequest,
        reAnalyze,
        deleteRequest,
        clearError,
        reset,
    };
});
