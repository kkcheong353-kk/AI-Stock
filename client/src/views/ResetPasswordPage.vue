<template>
    <div class="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-900 px-4">
        <div class="w-full max-w-md">
            <div
                class="bg-white dark:bg-surface-800 rounded-2xl shadow-xl p-8 border border-surface-100 dark:border-surface-700">
                <div class="text-center mb-8">
                    <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 mb-2">Reset Password</h1>
                    <p class="text-surface-500 dark:text-surface-400">Enter your new password</p>
                </div>

                <form @submit.prevent="handleSubmit" class="space-y-6">
                    <div class="space-y-2">
                        <label for="password"
                            class="block text-sm font-medium text-surface-700 dark:text-surface-200">New
                            Password</label>
                        <Password id="password" v-model="password" class="w-full" :feedback="true" toggleMask
                            required />
                    </div>

                    <div class="space-y-2">
                        <label for="confirmPassword"
                            class="block text-sm font-medium text-surface-700 dark:text-surface-200">Confirm
                            Password</label>
                        <Password id="confirmPassword" v-model="confirmPassword" class="w-full" :feedback="false"
                            toggleMask required />
                    </div>

                    <div v-if="localError || error"
                        class="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
                        {{ localError || error }}
                    </div>

                    <Button type="submit" label="Reset Password" class="w-full" :loading="isLoading" />
                </form>
            </div>
        </div>
        <Toast />
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { useToast } from 'primevue/usetoast';
import { useErrorHandler } from '@/composables/useErrorHandler';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const { resetPassword, isLoading, error } = useAuth();
const { handleError } = useErrorHandler();

const password = ref('');
const confirmPassword = ref('');
const localError = ref('');

const handleSubmit = async () => {
    localError.value = '';
    if (password.value !== confirmPassword.value) {
        localError.value = 'Passwords do not match';
        return;
    }

    const token = route.params.token as string;
    try {
        const response = await resetPassword(token, password.value);
        if (response.success) {
            toast.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Password reset successfully',
                life: 3000
            });
            setTimeout(() => {
                router.push('/login');
            }, 2000);
        }
    } catch (err) {
        handleError(err, { defaultTitle: 'Reset Failed' });
    }
};
</script>
