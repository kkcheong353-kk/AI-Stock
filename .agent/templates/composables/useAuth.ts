import { ref } from "vue";
import axiosInstance from "@/utils/axiosInstance";
import type { AuthResponse } from "@/types/auth";
import { API_ENDPOINTS } from "@/config/api";

export function useAuth() {
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    async function verifyEmail(token: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.get<AuthResponse>(API_ENDPOINTS.AUTH_VERIFY_EMAIL(token));
            return response.data;
        } catch (err: any) {
            error.value = err.response?.data?.error || "Email verification failed";
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function resendVerificationEmail() {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post<AuthResponse>(API_ENDPOINTS.AUTH_RESEND_VERIFICATION);
            return response.data;
        } catch (err: any) {
            error.value = err.response?.data?.error || "Failed to resend verification email";
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function forgotPassword(email: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post<AuthResponse>(API_ENDPOINTS.AUTH_FORGOT_PASSWORD, { email });
            return response.data;
        } catch (err: any) {
            error.value = err.response?.data?.error || "Failed to process request";
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function resetPassword(token: string, password: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.post<AuthResponse>(API_ENDPOINTS.AUTH_RESET_PASSWORD(token), { password });
            return response.data;
        } catch (err: any) {
            error.value = err.response?.data?.error || "Failed to reset password";
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    async function updateProfile(data: { displayName?: string; tel?: string }) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await axiosInstance.put<AuthResponse>(API_ENDPOINTS.AUTH_PROFILE, data);
            return response.data;
        } catch (err: any) {
            error.value = err.response?.data?.error || "Failed to update profile";
            throw err;
        } finally {
            isLoading.value = false;
        }
    }

    return {
        isLoading,
        error,
        verifyEmail,
        resendVerificationEmail,
        forgotPassword,
        resetPassword,
        updateProfile,
    };
}
