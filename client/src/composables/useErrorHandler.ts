/**
 * 統一錯誤處理 Composable
 * 提供集中化的錯誤處理邏輯,包括錯誤分類、Toast 通知等
 */
import { useToast } from "./useToast";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";

export interface ErrorHandlerOptions {
    /** 預設的錯誤標題 */
    defaultTitle?: string;
    /** 是否顯示 Toast 通知 */
    showToast?: boolean;
    /** 是否記錄到 Console (通常 Interceptor 已記錄,設為 false) */
    logToConsole?: boolean;
}

export interface ErrorInfo {
    /** 錯誤類型 */
    type: string;
    /** 原始錯誤訊息 */
    message: string;
    /** 顯示給使用者的訊息 */
    displayMessage: string;
    /** HTTP 狀態碼 (如果有) */
    statusCode?: number;
}

// 定義 API 錯誤回應介面
interface ApiErrorResponse {
    success: boolean;
    errorCode?: string;
    error: string;
    details?: any;
}

export function useErrorHandler() {
    const { error: toastError } = useToast();
    const router = useRouter();
    const { t, te } = useI18n(); // 使用 i18n

    // 翻譯錯誤訊息
    const translateError = (errorCode?: string, fallbackMessage: string = "Unknown error"): string => {
        if (!errorCode) return fallbackMessage;

        // 檢查是否有對應的翻譯 (使用 errors. 前綴)
        const errorKey = `errors.${errorCode}`;
        if (te(errorKey)) {
            return t(errorKey);
        }

        // 如果沒有翻譯，使用 fallback
        return fallbackMessage;
    };

    /**
     * 統一處理錯誤
     * @param error - 錯誤物件
     * @param options - 處理選項
     * @returns 錯誤資訊
     */
    function handleError(error: unknown, options: ErrorHandlerOptions = {}): ErrorInfo {
        const { defaultTitle = "操作失敗", showToast = true, logToConsole = false } = options;

        // 從增強的錯誤物件中提取資訊 (由 Axios Interceptor 增強)
        const enhancedError = error as any;
        const statusCode = enhancedError.response?.status || enhancedError.statusCode;
        const isNetworkError = enhancedError.message === "Network Error" || enhancedError.isNetworkError;

        // 嘗試從 API 回應中取得錯誤資訊
        let serverMessage = enhancedError.serverMessage;
        let errorCode = enhancedError.response?.data?.errorCode;

        // 如果有 API 回應資料，優先使用
        if (enhancedError.response && enhancedError.response.data) {
            const data = enhancedError.response.data as ApiErrorResponse;
            serverMessage = data.error;
            errorCode = data.errorCode;
        }

        const originalMessage = enhancedError.message || String(error);

        // 判斷錯誤類型並取得對應的標題和訊息
        const errorType = categorizeError({
            statusCode,
            isNetworkError,
            serverMessage,
            originalMessage,
            errorCode,
        });

        // Console logging (如果需要)
        if (logToConsole) {
            console.error(`[${errorType.type}]`, {
                statusCode,
                errorCode,
                message: originalMessage,
                displayMessage: errorType.message,
            });
        }

        // 顯示 Toast 通知
        // 注意: 401 錯誤通常由 Interceptor 處理導向，但這裡也可以顯示提示
        if (showToast) {
            toastError(errorType.title || defaultTitle, errorType.message);
        }

        // 特殊狀態碼處理
        if (statusCode === 401) {
            router.push("/login");
        }

        return {
            type: errorType.type,
            message: originalMessage,
            displayMessage: errorType.message,
            statusCode,
        };
    }

    /**
     * 分類錯誤類型並返回對應的標題和訊息
     */
    function categorizeError(params: { statusCode?: number; isNetworkError?: boolean; serverMessage?: string; originalMessage: string; errorCode?: string }) {
        const { statusCode, isNetworkError, serverMessage, originalMessage, errorCode } = params;

        // 1. 優先處理 Error Code (如果有)
        if (errorCode) {
            const translatedMessage = translateError(errorCode, serverMessage);
            // 如果翻譯結果與 fallback 不同，代表有找到翻譯，直接使用
            if (translatedMessage !== serverMessage) {
                return {
                    type: errorCode,
                    title: "錯誤",
                    message: translatedMessage,
                };
            }
        }

        // 2. 網路連線錯誤
        if (isNetworkError || originalMessage.includes("Network Error") || originalMessage.includes("ERR_CONNECTION_REFUSED")) {
            return {
                type: "NETWORK_ERROR",
                title: "伺服器連線失敗",
                message: translateError("NETWORK_ERROR", "無法連線到伺服器,請確認伺服器是否正在運行"),
            };
        }

        // 3. 根據 HTTP 狀態碼分類
        switch (statusCode) {
            case 400:
                return {
                    type: "BAD_REQUEST",
                    title: "請求錯誤",
                    message: serverMessage || "請求參數有誤,請檢查後重試",
                };

            case 401:
                return {
                    type: "AUTH_ERROR",
                    title: "認證失敗",
                    message: "您的登入已過期,請重新登入",
                };

            case 403:
                return {
                    type: "PERMISSION_ERROR",
                    title: "權限不足",
                    message: serverMessage || "您沒有權限執行此操作",
                };

            case 404:
                return {
                    type: "NOT_FOUND_ERROR",
                    title: "資源不存在",
                    message: serverMessage || "請求的資源不存在",
                };

            case 409:
                return {
                    type: "CONFLICT_ERROR",
                    title: "資料衝突",
                    message: serverMessage || "資料已存在或發生衝突",
                };

            case 422:
                return {
                    type: "VALIDATION_ERROR",
                    title: "驗證失敗",
                    message: serverMessage || "輸入的資料格式不正確",
                };

            case 429:
                return {
                    type: "RATE_LIMIT_ERROR",
                    title: "請求過於頻繁",
                    message: "您的請求過於頻繁,請稍後再試",
                };

            case 500:
                return {
                    type: "SERVER_ERROR",
                    title: "伺服器錯誤",
                    message: "伺服器發生錯誤,請稍後再試",
                };

            case 502:
            case 503:
            case 504:
                return {
                    type: "SERVICE_UNAVAILABLE",
                    title: "服務暫時無法使用",
                    message: "伺服器暫時無法處理請求,請稍後再試",
                };

            default:
                // 預設錯誤
                return {
                    type: "UNKNOWN_ERROR",
                    title: null,
                    message: serverMessage || originalMessage || "發生未知錯誤",
                };
        }
    }

    return {
        handleError,
        categorizeError,
    };
}
