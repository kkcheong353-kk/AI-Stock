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
        // Handle 401 Unauthorized
        if (error.response && error.response.status === 401) {
            // Clear token and redirect to login if needed
            // Note: We avoid direct router push here to prevent circular dependency if possible,
            // or we can use window.location.href, or handle it in the store.
            // For now, we'll just let the store/component handle the redirect or clear state.
            localStorage.removeItem("authToken");
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
