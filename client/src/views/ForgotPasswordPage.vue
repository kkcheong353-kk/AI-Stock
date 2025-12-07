<template>
    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
        <div class="w-full max-w-md">
            <div
                class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
                <div class="text-center mb-8">
                    <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Forgot Password</h1>
                    <p class="text-gray-500 dark:text-gray-400">Enter your email to reset your password</p>
                </div>

                <form @submit.prevent="handleSubmit" class="space-y-6">
                    <div class="space-y-2">
                        <label for="email"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Email</label>
                        <InputText id="email" v-model="email"
                            class="w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
                            placeholder="Enter your email" type="email" required />
                    </div>

                    <div v-if="error"
                        class="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
                        {{ error }}
                    </div>

                    <div v-if="successMessage"
                        class="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-3 rounded-lg text-sm">
                        {{ successMessage }}
                    </div>

                    <Button type="submit" label="Send Reset Link" class="w-full" :loading="isLoading" />

                    <div class="text-center text-sm">
                        <router-link to="/login"
                            class="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium hover:underline">Back
                            to
                            Login</router-link>
                    </div>
                </form>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useErrorHandler } from '@/composables/useErrorHandler';

const email = ref('');
const successMessage = ref('');
const { forgotPassword, isLoading, error } = useAuth();
const { handleError } = useErrorHandler();

const handleSubmit = async () => {
    successMessage.value = '';
    try {
        const response = await forgotPassword(email.value);
        if (response.success) {
            successMessage.value = response.message || 'If an account with that email exists, a password reset link has been sent.';
        }
    } catch (err) {
        handleError(err, { defaultTitle: 'Request Failed' });
    }
};
</script>
