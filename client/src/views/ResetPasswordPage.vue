<template>
    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
        <div class="w-full max-w-md">
            <div
                class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
                <div class="text-center mb-8">
                    <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Reset Password</h1>
                    <p class="text-gray-500 dark:text-gray-400">Enter your new password</p>
                </div>

                <form @submit.prevent="handleSubmit" class="space-y-6">
                    <div class="space-y-2">
                        <label for="password" class="block text-sm font-medium text-gray-700 dark:text-gray-200">New
                            Password</label>
                        <Password id="password" v-model="password" class="w-full"
                            :inputClass="'w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white'"
                            :feedback="true" toggleMask required />
                    </div>

                    <div class="space-y-2">
                        <label for="confirmPassword"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Confirm
                            Password</label>
                        <Password id="confirmPassword" v-model="confirmPassword" class="w-full"
                            :inputClass="'w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white'"
                            :feedback="false" toggleMask required />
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
