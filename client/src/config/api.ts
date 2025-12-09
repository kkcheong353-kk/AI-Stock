/**
 * API 配置文件
 * 統一管理所有 API 相關的配置
 */

// API 基礎 URL
// Production: 使用相對路徑 (前後端在同一個 domain)
// Development: 使用 localhost:3000
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? "" : "http://localhost:3000");

// API 端點
export const API_ENDPOINTS = {
    ANALYSIS_START: "/api/analysis/start",
    ANALYSIS_STATUS_STREAM: (requestId: string) => `/api/analysis/events/${requestId}`,
    ANALYSIS_REQUESTS: "/api/analysis/requests",
    ANALYSIS_RETRY: (requestId: string) => `/api/analysis/requests/${requestId}/retry`,
    ANALYSIS_DELETE: (requestId: string) => `/api/analysis/requests/${requestId}`,
    ANALYSIS_USER_EVENTS: "/api/analysis/events/user",

    // Auth Endpoints
    AUTH_LOGIN: "/api/auth/login",
    AUTH_REGISTER: "/api/auth/register",
    AUTH_VERIFY_EMAIL: (token: string) => `/api/auth/verify-email/${token}`,
    AUTH_RESEND_VERIFICATION: "/api/auth/resend-verification",
    AUTH_FORGOT_PASSWORD: "/api/auth/forgot-password",
    AUTH_RESET_PASSWORD: (token: string) => `/api/auth/reset-password/${token}`,
    AUTH_ME: "/api/auth/me",
    AUTH_PROFILE: "/api/auth/profile",

    // Config Endpoints
    APP_CONFIG: "/api/app-config",
    APP_CONFIG_SECTION: (section: string) => `/api/app-config/${section}`,
    APP_CONFIG_API_KEYS: "/api/app-config/api-keys",
    APP_CONFIG_RESET: "/api/app-config/reset",

    // Config Sections
    APP_CONFIG_VIRTUAL_MODES: "/api/app-config/virtualModes",
    APP_CONFIG_ANALYSIS_PARAMS: "/api/app-config/analysisParams",
    APP_CONFIG_DATA_FORMATS: "/api/app-config/dataFormats",
    APP_CONFIG_DATA_LOOKBACK: "/api/app-config/dataLookback",
    APP_CONFIG_CACHE_SETTINGS: "/api/app-config/cacheSettings",

    USER_CONFIG: "/api/user-config",

    // Stock Endpoints
    STOCKS_SEARCH: "/api/stocks",
    STOCK_MANAGEMENT: "/api/stock-management",
    STOCK_MANAGEMENT_DETAIL: (id: string) => `/api/stock-management/${id}`,
} as const;

// API 超時設定(毫秒)
export const API_TIMEOUT = 30000;

// 重試設定
export const API_RETRY = {
    MAX_ATTEMPTS: 3,
    DELAY: 1000, // 毫秒
} as const;
