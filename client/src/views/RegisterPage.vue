<template>
    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
        <div class="w-full max-w-md">
            <div
                class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
                <div class="text-center mb-8">
                    <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Create Account</h1>
                    <p class="text-gray-500 dark:text-gray-400">Join Trading Agent today</p>
                </div>

                <form @submit.prevent="handleRegister" class="space-y-6">
                    <!-- Username -->
                    <div class="space-y-2">
                        <label for="username"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Username</label>
                        <InputText id="username" v-model="form.username"
                            class="w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
                            :class="{ 'p-invalid': errors.username }" placeholder="Enter your username" />
                        <small class="text-red-500" v-if="errors.username">{{ errors.username }}</small>
                    </div>

                    <!-- Email -->
                    <div class="space-y-2">
                        <label for="email"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Email</label>
                        <InputText id="email" v-model="form.email"
                            class="w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
                            :class="{ 'p-invalid': errors.email }" placeholder="Enter your email" type="email" />
                        <small class="text-red-500" v-if="errors.email">{{ errors.email }}</small>
                    </div>

                    <!-- Password -->
                    <div class="space-y-2">
                        <label for="password"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Password</label>
                        <Password id="password" v-model="form.password" class="w-full"
                            :inputClass="'w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white'"
                            :class="{ 'p-invalid': errors.password }" toggleMask :feedback="true"
                            placeholder="Create a password">
                            <template #header>
                                <h6>Pick a password</h6>
                            </template>
                            <template #footer>
                                <Divider />
                                <p class="mt-2">Suggestions</p>
                                <ul class="pl-2 ml-2 mt-0 list-disc line-height-3">
                                    <li>At least one lowercase</li>
                                    <li>At least one uppercase</li>
                                    <li>At least one numeric</li>
                                    <li>Minimum 8 characters</li>
                                </ul>
                            </template>
                        </Password>
                        <small class="text-red-500" v-if="errors.password">{{ errors.password }}</small>
                    </div>

                    <!-- Confirm Password -->
                    <div class="space-y-2">
                        <label for="confirmPassword"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Confirm
                            Password</label>
                        <Password id="confirmPassword" v-model="form.confirmPassword" class="w-full"
                            :inputClass="'w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white'"
                            :class="{ 'p-invalid': errors.confirmPassword }" toggleMask :feedback="false"
                            placeholder="Confirm your password" />
                        <small class="text-red-500" v-if="errors.confirmPassword">{{ errors.confirmPassword }}</small>
                    </div>

                    <!-- Display Name (Optional) -->
                    <div class="space-y-2">
                        <label for="displayName"
                            class="block text-sm font-medium text-gray-700 dark:text-gray-200">Display Name
                            (Optional)</label>
                        <InputText id="displayName" v-model="form.displayName"
                            class="w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
                            placeholder="How should we call you?" />
                    </div>

                    <!-- Tel (Optional) -->
                    <div class="space-y-2">
                        <label for="tel" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Phone
                            Number
                            (Optional)</label>
                        <InputText id="tel" v-model="form.tel"
                            class="w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
                            placeholder="Your contact number" />
                    </div>

                    <!-- Error Message -->
                    <div v-if="authStore.error"
                        class="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
                        {{ authStore.error }}
                    </div>

                    <!-- Submit Button -->
                    <Button type="submit" label="Create Account" class="w-full" :loading="authStore.isLoading" />

                    <!-- Login Link -->
                    <div class="text-center text-sm text-gray-500 dark:text-gray-400">
                        Already have an account?
                        <router-link to="/login"
                            class="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium hover:underline">Sign
                            in</router-link>
                    </div>
                </form>
            </div>
        </div>
        <Toast />
    </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/composables/useToast';
import { useErrorHandler } from '@/composables/useErrorHandler';

const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();
const { handleError } = useErrorHandler();

const form = reactive({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    displayName: '',
    tel: ''
});

const errors = reactive({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
});

const validateForm = () => {
    let isValid = true;
    errors.username = '';
    errors.email = '';
    errors.password = '';
    errors.confirmPassword = '';

    if (!form.username) {
        errors.username = 'Username is required';
        isValid = false;
    }

    if (!form.email) {
        errors.email = 'Email is required';
        isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        errors.email = 'Invalid email format';
        isValid = false;
    }

    if (!form.password) {
        errors.password = 'Password is required';
        isValid = false;
    } else if (form.password.length < 8) {
        errors.password = 'Password must be at least 8 characters';
        isValid = false;
    }

    if (form.password !== form.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
        isValid = false;
    }

    return isValid;
};

const handleRegister = async () => {
    if (!validateForm()) return;

    try {
        await authStore.register({
            username: form.username,
            email: form.email,
            password: form.password,
            displayName: form.displayName,
            tel: form.tel
        });

        toast.success('Registration Successful', 'Please check your email to verify your account.', 5000);
        setTimeout(() => {
            router.push('/login');
        }, 2000);
    } catch (err) {
        handleError(err, { defaultTitle: 'Registration Failed' });
    }
};
</script>
