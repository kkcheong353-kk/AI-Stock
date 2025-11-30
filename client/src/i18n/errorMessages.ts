export const errorMessages: Record<string, Record<string, string>> = {
    "zh-TW": {
        // Auth
        AUTH_INVALID_CREDENTIALS: "帳號或密碼錯誤",
        AUTH_USER_NOT_FOUND: "找不到此使用者",
        AUTH_EMAIL_SEND_FAILED: "寄送驗證信失敗，請稍後再試",
        UNAUTHORIZED: "請先登入",
        FORBIDDEN: "權限不足",

        // Validation
        VALIDATION_ERROR: "資料驗證失敗",
        BAD_REQUEST: "請求參數錯誤",

        // System
        INTERNAL_SERVER_ERROR: "系統發生錯誤，請稍後再試",
        "Route Not Found": "找不到此路徑",
        DUPLICATE_ENTRY: "資料重複",
        INVALID_ID_FORMAT: "無效的 ID 格式",
    },
    en: {
        // Auth
        AUTH_INVALID_CREDENTIALS: "Invalid credentials",
        AUTH_USER_NOT_FOUND: "User not found",
        AUTH_EMAIL_SEND_FAILED: "Failed to send verification email",
        UNAUTHORIZED: "Unauthorized",
        FORBIDDEN: "Forbidden",

        // Validation
        VALIDATION_ERROR: "Validation failed",
        BAD_REQUEST: "Bad request",

        // System
        INTERNAL_SERVER_ERROR: "Internal server error",
        "Route Not Found": "Route not found",
        DUPLICATE_ENTRY: "Duplicate entry",
        INVALID_ID_FORMAT: "Invalid ID format",
    },
};
