<template>
    <div class="container mx-auto px-4 py-8">
        <div class="max-w-2xl mx-auto">
            <h1 class="text-3xl font-bold mb-8 text-surface-900 dark:text-surface-0">Profile Settings</h1>

            <div
                class="bg-white dark:bg-surface-800 rounded-xl shadow-sm border border-surface-100 dark:border-surface-700 p-6 mb-6">
                <h2 class="text-xl font-semibold mb-4">Account Information</h2>

                <div class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label
                                class="block text-sm font-medium text-surface-500 dark:text-surface-400 mb-1">Username</label>
                            <div class="text-lg font-medium">{{ authStore.user?.username }}</div>
                        </div>
                        <div>
                            <label
                                class="block text-sm font-medium text-surface-500 dark:text-surface-400 mb-1">Email</label>
                            <div class="flex items-center gap-2">
                                <div class="text-lg font-medium">{{ authStore.user?.email }}</div>
                                <Tag :severity="authStore.isEmailVerified ? 'success' : 'warning'"
                                    :value="authStore.isEmailVerified ? 'Verified' : 'Unverified'" />
                            </div>
                            <div v-if="!authStore.isEmailVerified" class="mt-2">
                                <Button label="Resend Verification Email" link size="small"
                                    @click="handleResendVerification" :loading="isLoading" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div
                class="bg-white dark:bg-surface-800 rounded-xl shadow-sm border border-surface-100 dark:border-surface-700 p-6">
                <h2 class="text-xl font-semibold mb-4">Edit Profile</h2>

                <form @submit.prevent="handleUpdateProfile" class="space-y-4">
                    <div class="space-y-2">
                        <label for="displayName"
                            class="block text-sm font-medium text-surface-700 dark:text-surface-200">Display
                            Name</label>
                        <InputText id="displayName" v-model="form.displayName" class="w-full" />
                    </div>

                    <div class="space-y-2">
                        <label for="tel" class="block text-sm font-medium text-surface-700 dark:text-surface-200">Phone
                            Number</label>
                        <InputText id="tel" v-model="form.tel" class="w-full" />
                    </div>

                    <div v-if="error" class="text-red-500 dark:text-red-400 text-sm">{{ error }}</div>

                    <div class="flex justify-end">
                        <Button type="submit" label="Save Changes" :loading="isLoading" />
                    </div>
                </form>
            </div>
        </div>
        <Toast />
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useAuthStore } from '@/stores/authStore';
import { useAuth } from '@/composables/useAuth';
import { useToast } from 'primevue/usetoast';
import { useErrorHandler } from '@/composables/useErrorHandler';

const authStore = useAuthStore();
const { updateProfile, resendVerificationEmail, isLoading, error } = useAuth();
const toast = useToast();
const { handleError } = useErrorHandler();

const form = reactive({
    displayName: '',
    tel: ''
});

onMounted(() => {
    if (authStore.user) {
        form.displayName = authStore.user.displayName || '';
        form.tel = authStore.user.tel || '';
    }
});

const handleUpdateProfile = async () => {
    try {
        const response = await updateProfile(form);
        if (response.success) {
            toast.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Profile updated successfully',
                life: 3000
            });
            await authStore.fetchCurrentUser(); // Refresh user data
        }
    } catch (err) {
        handleError(err, { defaultTitle: 'Update Failed' });
    }
};

const handleResendVerification = async () => {
    try {
        const response = await resendVerificationEmail();
        if (response.success) {
            toast.add({
                severity: 'success',
                summary: 'Email Sent',
                detail: 'Verification email has been resent.',
                life: 3000
            });
        }
    } catch (err) {
        handleError(err, { defaultTitle: 'Resend Failed' });
    }
};
</script>
