import { ref } from "vue";
import { useHistoryStore } from "@/stores/historyStore";
import { useAuthStore } from "@/stores/authStore";
import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";
import { EventSourcePolyfill } from "event-source-polyfill";

export function useUserRequestsStream() {
    const historyStore = useHistoryStore();
    const authStore = useAuthStore();
    const isConnected = ref(false);
    const isReconnecting = ref(false);
    const error = ref<string | null>(null);

    let eventSource: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 5;
    const BASE_RECONNECT_DELAY = 1000; // 1 second

    function checkAndAutoDisconnect() {
        // 檢查是否有進行中的請求
        const hasActive = historyStore.requests.some((r) => r.status === "pending" || r.status === "processing");

        if (!hasActive && isConnected.value) {
            console.log("📴 No active requests, disconnecting immediately");
            disconnect();
        }
    }

    function connect() {
        if (eventSource) {
            console.warn("SSE already connected");
            return;
        }

        const token = authStore.token;
        if (!token) {
            console.warn("No auth token available, skipping SSE connection");
            return;
        }

        const url = `${API_BASE_URL}${API_ENDPOINTS.ANALYSIS_USER_EVENTS}`;
        console.log("🔌 Connecting to user requests SSE:", url);

        try {
            // Setup local instance first
            const es = new EventSourcePolyfill(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                heartbeatTimeout: 45000,
            });

            es.onopen = () => {
                console.log("✅ SSE connection established");
                isConnected.value = true;
                isReconnecting.value = false;
                error.value = null;
                reconnectAttempts = 0;
            };

            es.onmessage = (event: MessageEvent) => {
                try {
                    const data = JSON.parse(event.data);

                    if (data.type === "initial") {
                        historyStore.setRequests(data.requests);
                        checkAndAutoDisconnect();
                    } else if (data.type === "update") {
                        historyStore.updateRequest(data);
                        checkAndAutoDisconnect();
                    } else if (data.type === "error") {
                        // 註: 目前後端在發送 type: "error" 後會立即關閉連線 (res.end())
                        // 因此這個分支實際上不會被執行到，因為 onerror 會先觸發
                        // 保留此邏輯以備未來後端可能在保持連線的情況下發送錯誤訊息
                        console.error("❌ SSE error from server:", data.error);
                        error.value = data.error;
                    }
                } catch (err) {
                    console.error("Failed to parse SSE message:", err);
                }
            };

            es.onerror = (err: any) => {
                console.error("❌ SSE connection error:", err);
                isConnected.value = false;
                error.value = "Connection lost";

                if (eventSource) {
                    eventSource.close();
                    eventSource = null;
                }

                // 檢查是否有進行中的請求，沒有的話就不重連
                const hasActive = historyStore.requests.some((r) => r.status === "pending" || r.status === "processing");

                if (!hasActive) {
                    console.log("📴 No active requests, skipping reconnection");
                    error.value = null; // 清除錯誤狀態（因為沒有必要重連）
                    isReconnecting.value = false;
                    return;
                }

                // 有進行中的請求才嘗試重連
                if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
                    const delay = BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttempts);
                    console.log(`🔄 Reconnecting in ${delay}ms (attempt ${reconnectAttempts + 1}/${MAX_RECONNECT_ATTEMPTS})`);

                    isReconnecting.value = true;
                    reconnectAttempts++;

                    reconnectTimeout = setTimeout(() => {
                        connect();
                    }, delay);
                } else {
                    console.error("❌ Max reconnection attempts reached");
                    error.value = "Failed to reconnect";
                    isReconnecting.value = false;
                }
            };

            eventSource = es as any;
        } catch (err) {
            console.error("Failed to create EventSource:", err);
            error.value = "Failed to establish connection";
        }
    }

    function disconnect() {
        console.log("🔌 Disconnecting from user requests SSE");

        if (reconnectTimeout) {
            clearTimeout(reconnectTimeout);
            reconnectTimeout = null;
        }

        if (eventSource) {
            eventSource.close();
            eventSource = null;
        }

        isConnected.value = false;
        isReconnecting.value = false;
        reconnectAttempts = 0;
    }

    return {
        connect,
        disconnect,
        isConnected,
        isReconnecting,
        error,
    };
}
