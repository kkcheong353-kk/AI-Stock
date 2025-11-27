import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";

export function useAnalysis() {
    async function startAnalysis(ticker: string, date: Date, marketType: string) {
        // 保留原始時間和時區資訊，不重置為午夜
        const dateForAnalysis = new Date(date);

        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ANALYZE}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ticker,
                date: dateForAnalysis.toISOString(), // 傳送完整 ISO 字符串，包含時區
                marketType,
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to start analysis");
        }

        return await response.json();
    }

    return {
        startAnalysis,
    };
}
