import { API_BASE_URL, API_ENDPOINTS } from "@/config/api";
import axiosInstance from "@/utils/axiosInstance";

export function useAnalysis() {
    async function startAnalysis(ticker: string, date: Date, marketType: string) {
        // 保留原始時間和時區資訊，不重置為午夜
        const dateForAnalysis = new Date(date);

        const response = await axiosInstance.post(API_ENDPOINTS.ANALYSIS_START, {
            ticker,
            date: dateForAnalysis.toISOString(), // 傳送完整 ISO 字符串，包含時區
            marketType,
        });

        return response.data;
    }

    return {
        startAnalysis,
    };
}
