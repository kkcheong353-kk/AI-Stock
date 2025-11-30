export default {
    errors: {
        // Auth errors
        AUTH_INVALID_CREDENTIALS: "帳號或密碼錯誤",
        AUTH_USER_NOT_FOUND: "找不到此使用者",
        AUTH_EMAIL_SEND_FAILED: "寄送驗證信失敗，請稍後再試",
        UNAUTHORIZED: "請先登入",
        FORBIDDEN: "權限不足",

        // Validation errors
        VALIDATION_ERROR: "資料驗證失敗",
        BAD_REQUEST: "請求參數錯誤",

        // System errors
        INTERNAL_SERVER_ERROR: "系統發生錯誤，請稍後再試",
        ROUTE_NOT_FOUND: "找不到此路徑",
        DUPLICATE_ENTRY: "資料重複",
        INVALID_ID_FORMAT: "無效的 ID 格式",

        // Network errors
        NETWORK_ERROR: "無法連線到伺服器，請確認伺服器是否正在運行",
    },
};
