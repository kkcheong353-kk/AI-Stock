<template>
    <div class="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-900 px-4">
        <div
            class="w-full max-w-md bg-white dark:bg-surface-800 rounded-2xl shadow-xl p-8 border border-surface-100 dark:border-surface-700 text-center">
            <div v-if="isLoading">
                <i class="pi pi-spin pi-spinner text-4xl text-primary-500 mb-4"></i>
                <h2 class="text-xl font-semibold">Verifying your email...</h2>
            </div>

            <div v-else-if="success">
                <i class="pi pi-check-circle text-4xl text-green-500 mb-4"></i>
                <h2 class="text-xl font-semibold mb-2">Email Verified!</h2>
                <p class="text-surface-500 dark:text-surface-400 mb-6">Your email has been successfully verified.</p>
                <Button label="Go to Login" @click="router.push('/login')" />
            </div>

            <div v-else>
                <i class="pi pi-times-circle text-4xl text-red-500 mb-4"></i>
                <h2 class="text-xl font-semibold mb-2">Verification Failed</h2>
                <p class="text-surface-500 dark:text-surface-400 mb-6">{{ error || 'Invalid link.' }}</p>
                <Button label="Back to Login" severity="secondary" @click="router.push('/login')" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { useErrorHandler } from '@/composables/useErrorHandler';

const route = useRoute();
const router = useRouter();
const { verifyEmail, isLoading, error } = useAuth();
const { handleError } = useErrorHandler();
const success = ref(false);

onMounted(async () => {
    const token = route.params.token as string;
    if (token) {
        try {
            const response = await verifyEmail(token);
            if (response.success) {
                success.value = true;
            }
        } catch (err) {
            handleError(err, { defaultTitle: 'Verification Failed' });
        }
    }
});
</script>
