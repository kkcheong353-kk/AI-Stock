<template>
  <div class="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-900 px-4">
    <div class="w-full max-w-md">
      <div
        class="bg-white dark:bg-surface-800 rounded-2xl shadow-xl p-8 border border-surface-100 dark:border-surface-700">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-surface-900 dark:text-surface-0 mb-2">Welcome Back</h1>
          <p class="text-surface-500 dark:text-surface-400">Sign in to continue to Trading Agent</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-6">
          <!-- Username -->
          <div class="space-y-2">
            <label for="username"
              class="block text-sm font-medium text-surface-700 dark:text-surface-200">Username</label>
            <InputText id="username" v-model="credentials.username" class="w-full" placeholder="Enter your username"
              required />
          </div>

          <!-- Password -->
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <label for="password"
                class="block text-sm font-medium text-surface-700 dark:text-surface-200">Password</label>
              <router-link to="/forgot-password"
                class="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 hover:underline">Forgot
                password?</router-link>
            </div>
            <Password id="password" v-model="credentials.password" class="w-full" :feedback="false" toggleMask
              placeholder="Enter your password" required />
          </div>

          <!-- Error Message -->
          <div v-if="authStore.error"
            class="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
            {{ authStore.error }}
          </div>

          <!-- Submit Button -->
          <Button type="submit" label="Sign In" class="w-full" :loading="authStore.isLoading" />

          <!-- Register Link -->
          <div class="text-center text-sm text-surface-500 dark:text-surface-400">
            Don't have an account?
            <router-link to="/register"
              class="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium hover:underline">Create
              account</router-link>
          </div>
        </form>
      </div>
    </div>
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/composables/useToast';
import { useErrorHandler } from '@/composables/useErrorHandler';

const router = useRouter();
const authStore = useAuthStore();
const toast = useToast();
const { handleError } = useErrorHandler();

const credentials = reactive({
  username: '',
  password: ''
});

const handleLogin = async () => {
  try {
    await authStore.login({
      username: credentials.username,
      password: credentials.password
    });

    toast.success('Welcome back!', 'Successfully logged in');
    router.push('/analysis');
  } catch (err) {
    handleError(err, { defaultTitle: 'Login Failed' });
  }
};
</script>
