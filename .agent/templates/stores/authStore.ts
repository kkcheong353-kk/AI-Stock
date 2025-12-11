import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { User, LoginCredentials, RegisterData, AuthResponse } from "@/types/auth";
import axiosInstance from "@/utils/axiosInstance";
import { API_ENDPOINTS } from "@/config/api";

export const useAuthStore = defineStore("auth", () => {
    const user = ref<User | null>(null);
    const token = ref<string | null>(localStorage.getItem("authToken"));
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    const isAuthenticated = computed(() => !!token.value);
    const isAdmin = computed(() => user.value?.role === "admin");
    const isEmailVerified = computed(() => user.value?.isEmailVerified ?? false);

    async function login(credentials: LoginCredentials) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post<AuthResponse>(API_ENDPOINTS.AUTH_LOGIN, credentials);
            if (response.data.success && response.data.data?.token && response.data.data?.user) {
                token.value = response.data.data.token;
                user.value = response.data.data.user;
                localStorage.setItem("authToken", response.data.data.token);
                return true;
            } else {
                const errorMessage = response.data.error || "Login failed";
                error.value = errorMessage;
                throw new Error(errorMessage);
            }
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || "Login failed";
            error.value = errorMessage;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function register(data: RegisterData) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post<AuthResponse>(API_ENDPOINTS.AUTH_REGISTER, data);
            if (response.data.success) {
                return true;
            } else {
                const errorMessage = response.data.error || "Registration failed";
                error.value = errorMessage;
                throw new Error(errorMessage);
            }
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || "Registration failed";
            error.value = errorMessage;
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    function logout() {
        token.value = null;
        user.value = null;
        localStorage.removeItem("authToken");
    }

    async function fetchCurrentUser() {
        if (!token.value) return;

        isLoading.value = true;
        try {
            const response = await axiosInstance.get<{ success: boolean; data: { user: User } }>(API_ENDPOINTS.AUTH_ME);
            if (response.data.success && response.data.data?.user) {
                user.value = response.data.data.user;
            } else {
                logout();
            }
        } catch (err) {
            logout();
        } finally {
            isLoading.value = false;
        }
    }

    return {
        user,
        token,
        isLoading,
        error,
        isAuthenticated,
        isAdmin,
        isEmailVerified,
        login,
        register,
        logout,
        fetchCurrentUser,
    };
});
