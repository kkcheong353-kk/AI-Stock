/**
 * API 配置文件
 * 統一管理所有 API 相關的配置
 */

// API 基礎 URL，支持環境變數覆蓋
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

// API 端點
export const API_ENDPOINTS = {
    ANALYZE: "/api/analysis",
    ANALYSIS_STATUS_STREAM: (requestId: string) => `/api/analysis/status/${requestId}`,
    ANALYSIS_REQUESTS: "/api/analysis/requests",
    ANALYSIS_RETRY: (requestId: string) => `/api/analysis/retry/${requestId}`,
    ANALYSIS_DELETE: (requestId: string) => `/api/analysis/${requestId}`,
} as const;

// API 超時設定（毫秒）
export const API_TIMEOUT = 30000;

// 重試設定
export const API_RETRY = {
    MAX_ATTEMPTS: 3,
    DELAY: 1000, // 毫秒
} as const;
