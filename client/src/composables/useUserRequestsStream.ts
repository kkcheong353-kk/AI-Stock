import { ref, onUnmounted } from "vue";
import { useHistoryStore } from "@/stores/historyStore";
import { useAuthStore } from "@/stores/authStore";
import { API_BASE_URL } from "@/config/api";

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

        // Use strict concatenation to ensure correct URL formation
        // API_BASE_URL is from config/api.ts which handles production/dev logic
        const url = `${API_BASE_URL}/api/analysis/events/user?token=${token}`;
        console.log("🔌 Connecting to user requests SSE:", url);

        try {
            eventSource = new EventSource(url, {
                withCredentials: true, // Include auth cookies if any, though key is query param
            });

            eventSource.onopen = () => {
                console.log("✅ SSE connection established");
                isConnected.value = true;
                isReconnecting.value = false;
                error.value = null;
                reconnectAttempts = 0;
            };

            eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    // console.log('📨 SSE message received:', data.type);

                    if (data.type === "initial") {
                        // Initial state: replace all requests
                        historyStore.setRequests(data.requests);
                    } else if (data.type === "update") {
                        // Update: merge with existing request
                        historyStore.updateRequest(data);
                    } else if (data.type === "error") {
                        console.error("❌ SSE error from server:", data.error);
                        error.value = data.error;
                    }
                } catch (err) {
                    console.error("Failed to parse SSE message:", err);
                }
            };

            eventSource.onerror = (err) => {
                console.error("❌ SSE connection error:", err);
                isConnected.value = false;
                error.value = "Connection lost";

                // Close current connection
                eventSource?.close();
                eventSource = null;

                // Attempt reconnection with exponential backoff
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

    // Auto cleanup on component unmount
    onUnmounted(() => {
        disconnect();
    });

    return {
        connect,
        disconnect,
        isConnected,
        isReconnecting,
        error,
    };
}
