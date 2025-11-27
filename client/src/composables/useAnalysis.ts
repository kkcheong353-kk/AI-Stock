import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";

export function useAnalysis() {
    async function startAnalysis(ticker: string, date: Date, marketType: string) {
        const dateForAnalysis = new Date(date);
        dateForAnalysis.setHours(0, 0, 0, 0);

        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.ANALYZE}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ticker,
                date: dateForAnalysis.toISOString().split("T")[0],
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
