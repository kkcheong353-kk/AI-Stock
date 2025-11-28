import { ref, reactive, computed } from "vue";
import type { WorkflowStep, GlobalInfo } from "@/types";
import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";

export function useWorkflow() {
    const workflow = ref<WorkflowStep[]>([]);
    const globalInfo = reactive<GlobalInfo>({
        error: null,
        totalDuration: null,
        totalTokenUsage: null,
    });
    const loading = ref(false);
    const currentRequestId = ref<string | null>(null);
    const status = ref('pending');

    // SSE connection reference
    let currentEventSource: EventSource | null = null;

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
        // Close existing connection if any
        if (currentEventSource) {
            currentEventSource.close();
        }

        const eventSource = new EventSource(`${API_BASE_URL}${API_ENDPOINTS.ANALYSIS_STATUS_STREAM(requestId)}`);
        currentEventSource = eventSource;

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                console.log("Received SSE event:", data);

                switch (data.type) {
                    case "initial":
                        // Receive complete initial state
                        workflow.value = data.workflow;
                        globalInfo.totalTokenUsage = data.tokenUsage;
                        globalInfo.totalDuration = data.duration;
                        status.value = data.status;

                        if (data.status === "completed" || data.status === "failed") {
                            loading.value = false;
                            globalInfo.error = data.error;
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
                            globalInfo.totalTokenUsage = data.tokenUsage;
                        }

                        if (data.duration) {
                            globalInfo.totalDuration = data.duration;
                        }

                        status.value = data.status;
                        break;

                    case "finish":
                        // Final completion event
                        if (data.tokenUsage) {
                            globalInfo.totalTokenUsage = data.tokenUsage;
                        }
                        if (data.duration) {
                            globalInfo.totalDuration = data.duration;
                        }
                        status.value = data.status;
                        loading.value = false;
                        eventSource.close();
                        break;

                    case "error":
                        globalInfo.error = data.error;
                        status.value = 'error';
                        loading.value = false;
                        eventSource.close();
                        break;
                }
            } catch (error) {
                console.error("Error parsing SSE data:", error);
            }
        };

        eventSource.onerror = (error) => {
            console.error("SSE connection error:", error);
            globalInfo.error = "Connection error";
            loading.value = false;
            eventSource.close();
        };

        return eventSource;
    }

    // Disconnect SSE
    function disconnectSSE() {
        if (currentEventSource) {
            console.log('Disconnecting SSE connection');
            currentEventSource.close();
            currentEventSource = null;
        }
    }

    // Reset workflow state
    function reset() {
        // Disconnect SSE when resetting
        disconnectSSE();

        workflow.value.forEach((step) => {
            step.status = "idle";
            step.report = undefined;
        });
        globalInfo.error = null;
        globalInfo.totalDuration = null;
        globalInfo.totalTokenUsage = null;
        status.value = 'pending';
    }

    return {
        // State
        workflow,
        globalInfo,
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
