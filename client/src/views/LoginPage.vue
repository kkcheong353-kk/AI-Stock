<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50">
    <Card class="w-full max-w-md">
      <template #title>
        <h1 class="text-2xl font-bold text-center text-primary">登入系統</h1>
      </template>

      <template #content>
        <form @submit.prevent="handleLogin" class="space-y-4">
          <div class="flex flex-col">
            <label for="username" class="mb-2 font-medium">用戶名稱</label>
            <InputText id="username" v-model="credentials.username" placeholder="輸入用戶名稱" required />
          </div>

          <div class="flex flex-col">
            <label for="password" class="mb-2 font-medium">密碼</label>
            <Password id="password" v-model="credentials.password" placeholder="輸入密碼"
              :feedback="false" :toggleMask="true" required />
          </div>

          <div class="flex items-center">
            <Checkbox id="remember" v-model="credentials.remember" />
            <label for="remember" class="ml-2">記住我</label>
          </div>

          <Button type="submit" label="登入" class="w-full" :loading="loading" />
        </form>

        <div class="text-center mt-4">
          <p class="text-sm text-gray-600">
            還沒有帳號？
            <router-link to="/register" class="text-primary hover:underline">註冊</router-link>
          </p>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Checkbox from 'primevue/checkbox'
import Button from 'primevue/button'

const router = useRouter()
const loading = ref(false)

const credentials = reactive({
  username: '',
  password: '',
  remember: false
})

async function handleLogin() {
  loading.value = true
  try {
    // TODO: Implement actual login logic
    console.log('Login attempt:', credentials)

    // Mock successful login
    setTimeout(() => {
      router.push('/analysis')
    }, 1000)
  } catch (error) {
    console.error('Login failed:', error)
  } finally {
    loading.value = false
  }
}
</script>