import axios from "axios";

// Create axios instance
const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000", // Fallback to localhost
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

// Request interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("authToken");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor
axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // 統一錯誤格式化
        const enhancedError = {
            ...error,
            isNetworkError: !error.response,
            statusCode: error.response?.status,
            serverMessage: error.response?.data?.message || error.response?.data?.error,
            originalError: error,
        };

        // Handle 401 Unauthorized
        if (error.response && error.response.status === 401) {
            // Clear token
            localStorage.removeItem("authToken");

            // Redirect to login using window.location to ensure full reload/reset
            // Only redirect if not already on login page to avoid loops
            if (!window.location.pathname.includes("/login")) {
                window.location.href = "/login";
            }
        }

        // Log error for debugging (but not 401s as they are expected)
        if (error.response?.status !== 401) {
            console.error("[API Error]", {
                url: error.config?.url,
                method: error.config?.method,
                status: error.response?.status,
                message: enhancedError.serverMessage || error.message,
            });
        }

        return Promise.reject(enhancedError);
    }
);

export default axiosInstance;
