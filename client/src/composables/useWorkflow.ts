import { ref, reactive, computed } from "vue";
import type { WorkflowStep, AnalysisMetaInfo } from "@/types";
import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";
import { EventSourcePolyfill } from "event-source-polyfill";
import { useAuthStore } from "@/stores/authStore";

export function useWorkflow() {
    const workflow = ref<WorkflowStep[]>([]);
    const analysisMetaInfo = reactive<AnalysisMetaInfo>({
        ticker: null,
        tradingDateStr: null,
        marketType: null,
        proposal: null,
        riskLevel: null,
        createdAt: null,
        error: null,
        totalDuration: null,
        totalTokenUsage: null,
    });
    const loading = ref(false);
    const currentRequestId = ref<string | null>(null);
    const status = ref("pending");

    // SSE connection reference
    let currentEventSource: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 3;

    // Computed properties
    const completedSteps = computed(() => {
        return workflow.value.filter((step) => step.status === "completed" && step.report);
    });

    const progress = computed(() => {
        if (workflow.value.length === 0) return 0;
        const completed = workflow.value.filter((s) => s.status === "completed").length;
        return Math.round((completed / workflow.value.length) * 100);
    });

    // SSE connection
    function connectSSE(requestId: string) {
        // 清空舊狀態，避免顯示上一個請求的數據
        reset();
        // 設置載入狀態
        loading.value = true;

        const authStore = useAuthStore();
        const token = authStore.token;

        if (!token) {
            console.warn("No auth token available, skipping SSE connection");
            return null;
        }

        const eventSource = new EventSourcePolyfill(`${API_BASE_URL}${API_ENDPOINTS.ANALYSIS_STATUS_STREAM(requestId)}`, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            heartbeatTimeout: 45000,
        });
        currentEventSource = eventSource as any; // Cast to any because EventSourcePolyfill type might not perfectly match native EventSource

        eventSource.onmessage = (event: MessageEvent) => {
            try {
                const data = JSON.parse(event.data);
                console.log("Received SSE event:", data);

                switch (data.type) {
                    case "initial":
                        // Receive complete initial state
                        workflow.value = data.workflow;
                        analysisMetaInfo.totalTokenUsage = data.tokenUsage;
                        analysisMetaInfo.totalDuration = data.duration;
                        status.value = data.status;
                        // 整合請求資訊
                        analysisMetaInfo.ticker = data.ticker;
                        analysisMetaInfo.tradingDateStr = data.tradingDateStr;
                        analysisMetaInfo.marketType = data.marketType;
                        analysisMetaInfo.proposal = data.proposal;
                        analysisMetaInfo.riskLevel = data.riskLevel;
                        analysisMetaInfo.createdAt = data.createdAt;

                        // Connection successful, reset attempts
                        reconnectAttempts = 0;

                        if (data.status === "completed" || data.status === "failed") {
                            loading.value = false;
                            analysisMetaInfo.error = data.error;
                            eventSource.close();
                        }
                        break;

                    case "update":
                        // Incremental update
                        if (data.stepUpdate) {
                            const step = workflow.value.find((s) => s.id === data.stepUpdate.stepId);
                            if (step) {
                                step.status = data.stepUpdate.stepStatus;
                                if (data.stepUpdate.report) {
                                    step.report = data.stepUpdate.report;
                                }
                            }
                        }

                        if (data.tokenUsage) {
                            analysisMetaInfo.totalTokenUsage = data.tokenUsage;
                        }

                        if (data.duration) {
                            analysisMetaInfo.totalDuration = data.duration;
                        }

                        status.value = data.status;
                        break;

                    case "finish":
                        // Final completion event
                        if (data.tokenUsage) {
                            analysisMetaInfo.totalTokenUsage = data.tokenUsage;
                        }
                        if (data.duration) {
                            analysisMetaInfo.totalDuration = data.duration;
                        }
                        // Update proposal and riskLevel if provided in finish event
                        if (data.proposal) {
                            analysisMetaInfo.proposal = data.proposal;
                        }
                        if (data.riskLevel) {
                            analysisMetaInfo.riskLevel = data.riskLevel;
                        }
                        status.value = data.status;
                        loading.value = false;
                        eventSource.close();
                        break;

                    case "error":
                        analysisMetaInfo.error = data.error;
                        status.value = "error";
                        loading.value = false;
                        eventSource.close();
                        break;
                }
            } catch (error) {
                console.error("Error parsing SSE data:", error);
            }
        };

        eventSource.onerror = (error: Event) => {
            console.error("SSE connection error:", error);

            if (eventSource) {
                eventSource.close();
            }

            // Only attempt reconnection if analysis is still active (pending/processing)
            if (status.value === "pending" || status.value === "processing") {
                if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
                    const delay = 2000 * Math.pow(2, reconnectAttempts);
                    console.log(`🔄 Reconnecting to workflow stream in ${delay}ms... (Attempt ${reconnectAttempts + 1}/${MAX_RECONNECT_ATTEMPTS})`);

                    reconnectAttempts++;
                    reconnectTimeout = setTimeout(() => {
                        connectSSE(requestId);
                    }, delay);
                } else {
                    console.error("❌ Max reconnection attempts reached for workflow stream");
                    analysisMetaInfo.error = "Connection lost. Please refresh the page.";
                    loading.value = false;
                }
            } else {
                console.log("Analysis not active, not reconnecting.");
                loading.value = false;
            }
        };

        return eventSource;
    }

    // Disconnect SSE
    function disconnectSSE() {
        if (reconnectTimeout) {
            clearTimeout(reconnectTimeout);
            reconnectTimeout = null;
        }

        if (currentEventSource) {
            console.log("Disconnecting SSE connection");
            currentEventSource.close();
            currentEventSource = null;
        }
        reconnectAttempts = 0;
    }

    // Reset workflow state
    function reset() {
        // Disconnect SSE when resetting
        disconnectSSE();

        // 清空 workflow 狀態
        workflow.value = [];
        analysisMetaInfo.error = null;
        analysisMetaInfo.totalDuration = null;
        analysisMetaInfo.totalTokenUsage = null;
        analysisMetaInfo.ticker = null;
        analysisMetaInfo.tradingDateStr = null;
        analysisMetaInfo.marketType = null;
        analysisMetaInfo.proposal = null;
        analysisMetaInfo.riskLevel = null;
        analysisMetaInfo.createdAt = null;
        status.value = "pending";
        loading.value = false; // 重置載入狀態
    }

    return {
        // State
        workflow,
        analysisMetaInfo,
        loading,
        currentRequestId,
        status,

        // Computed
        completedSteps,
        progress,

        // Methods
        connectSSE,
        disconnectSSE,
        reset,
    };
}
