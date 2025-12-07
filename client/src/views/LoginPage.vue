<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
    <div class="w-full max-w-md">
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Welcome Back</h1>
          <p class="text-gray-500 dark:text-gray-400">Sign in to continue to Trading Agent</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-6">
          <!-- Username -->
          <div class="space-y-2">
            <label for="username" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Username</label>
            <InputText id="username" v-model="credentials.username"
              class="w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white"
              placeholder="Enter your username" required />
          </div>

          <!-- Password -->
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <label for="password" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Password</label>
              <router-link to="/forgot-password"
                class="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 hover:underline">Forgot
                password?</router-link>
            </div>
            <Password id="password" v-model="credentials.password" class="w-full"
              :inputClass="'w-full bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white'"
              :feedback="false" toggleMask placeholder="Enter your password" required />
          </div>

          <!-- Error Message -->
          <div v-if="authStore.error"
            class="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
            {{ authStore.error }}
          </div>

          <!-- Submit Button -->
          <Button type="submit" label="Sign In" class="w-full" :loading="authStore.isLoading" />

          <!-- Register Link -->
          <div class="text-center text-sm text-gray-500 dark:text-gray-400">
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
