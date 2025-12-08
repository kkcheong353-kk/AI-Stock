<template>
  <div class="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-800">
    <div class="max-w-7xl mx-auto px-4">
      <div class="flex justify-between items-center h-16">
        <!-- Logo -->
        <router-link to="/analysis" class="flex items-center space-x-2">
          <i class="pi pi-chart-line text-2xl text-blue-600 dark:text-blue-400"></i>
          <span class="text-xl font-bold text-blue-600 dark:text-blue-400">TradingAgent</span>
        </router-link>

        <!-- Navigation Menu -->
        <nav class="hidden md:flex space-x-8">
          <router-link v-for="item in menuItems" :key="item.path" :to="item.path"
            class="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            :class="isActive(item.path) ? 'bg-blue-50 dark:bg-gray-800 text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800'">
            <i :class="item.icon"></i>
            <span>{{ item.label }}</span>
          </router-link>
        </nav>

        <!-- Desktop User Menu -->
        <div class="hidden md:flex items-center space-x-4">
          <template v-if="authStore.isAuthenticated">
            <div class="relative" @mouseenter="showDropdown" @mouseleave="hideDropdownDelayed">
              <button
                class="flex items-center space-x-2 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none">
                <span class="font-medium">{{ authStore.user?.displayName || authStore.user?.username }}</span>
                <i class="pi pi-chevron-down text-xs"></i>
              </button>
              <!-- Dropdown -->
              <div v-show="isDropdownVisible"
                class="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg dark:shadow-gray-900/50 py-1 border border-gray-100 dark:border-gray-700 z-50">
                <router-link to="/profile" @click="hideDropdown"
                  class="block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Profile</router-link>
                <button @click="handleLogout"
                  class="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">Logout</button>
              </div>
            </div>
          </template>
          <template v-else>
            <router-link to="/login"
              class="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium">Login</router-link>
            <router-link to="/register"
              class="bg-blue-600 dark:bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 dark:hover:bg-blue-700 transition-colors">Sign
              Up</router-link>
          </template>
        </div>

        <!-- Mobile Menu Button -->
        <button @click="toggleMobileMenu"
          class="md:hidden p-2 rounded-md text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800">
          <i class="pi pi-bars text-xl"></i>
        </button>
      </div>

      <!-- Mobile Menu -->
      <div v-if="showMobileMenu"
        class="md:hidden border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div class="px-2 pt-2 pb-3 space-y-1">
          <router-link v-for="item in menuItems" :key="item.path" :to="item.path" @click="closeMobileMenu"
            class="flex items-center space-x-2 px-3 py-2 rounded-md text-base font-medium"
            :class="isActive(item.path) ? 'bg-primary-50 dark:bg-gray-800 text-primary dark:text-blue-400' : 'text-gray-700 dark:text-gray-300 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800'">
            <i :class="item.icon"></i>
            <span>{{ item.label }}</span>
          </router-link>

          <div class="border-t my-2 pt-2">
            <template v-if="authStore.isAuthenticated">
              <router-link to="/profile" @click="closeMobileMenu"
                class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800">Profile</router-link>
              <button @click="handleLogout"
                class="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">Logout</button>
            </template>
            <template v-else>
              <router-link to="/login" @click="closeMobileMenu"
                class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800">Login</router-link>
              <router-link to="/register" @click="closeMobileMenu"
                class="block px-3 py-2 rounded-md text-base font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-gray-800">Sign
                Up</router-link>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const showMobileMenu = ref(false)
const isDropdownVisible = ref(false)

// 用於延遲隱藏 dropdown 的 timer
let hideDropdownTimer: ReturnType<typeof setTimeout> | null = null

const menuItems = [
  {
    path: '/analysis',
    label: '分析',
    icon: 'pi pi-chart-line'
  },
  {
    path: '/history',
    label: '歷史',
    icon: 'pi pi-history'
  },
  {
    path: '/settings',
    label: '設定',
    icon: 'pi pi-cog'
  },
  {
    path: '/admin/stocks',
    label: '管理',
    icon: 'pi pi-database'
  }
]

function isActive(path: string): boolean {
  return route.path === path
}

function toggleMobileMenu() {
  showMobileMenu.value = !showMobileMenu.value
}

function closeMobileMenu() {
  showMobileMenu.value = false
}

function handleLogout() {
  authStore.logout()
  hideDropdown()
  closeMobileMenu()
  router.push('/login')
}

// 顯示 dropdown
function showDropdown() {
  // 清除任何待執行的隱藏計時器
  if (hideDropdownTimer) {
    clearTimeout(hideDropdownTimer)
    hideDropdownTimer = null
  }
  isDropdownVisible.value = true
}

// 隱藏 dropdown (立即)
function hideDropdown() {
  // 清除任何待執行的隱藏計時器
  if (hideDropdownTimer) {
    clearTimeout(hideDropdownTimer)
    hideDropdownTimer = null
  }
  isDropdownVisible.value = false
}

// 隱藏 dropdown (帶延遲) - 用於 mouseleave
function hideDropdownDelayed() {
  // 設定延遲隱藏,給使用者時間移動滑鼠到 dropdown
  hideDropdownTimer = setTimeout(() => {
    isDropdownVisible.value = false
  }, 200) // 200ms 延遲
}
</script>