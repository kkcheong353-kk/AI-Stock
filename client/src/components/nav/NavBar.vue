<template>
  <div class="bg-white shadow-sm border-b">
    <div class="max-w-7xl mx-auto px-4">
      <div class="flex justify-between items-center h-16">
        <!-- Logo -->
        <router-link to="/analysis" class="flex items-center space-x-2">
          <i class="pi pi-chart-line text-2xl text-primary"></i>
          <span class="text-xl font-bold text-primary">TradingAgent</span>
        </router-link>

        <!-- Navigation Menu -->
        <nav class="hidden md:flex space-x-8">
          <router-link
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            class="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            :class="isActive(item.path) ? 'bg-primary-50 text-primary' : 'text-gray-700 hover:text-primary hover:bg-gray-50'"
          >
            <i :class="item.icon"></i>
            <span>{{ item.label }}</span>
          </router-link>
        </nav>

        <!-- Mobile Menu Button -->
        <button
          @click="toggleMobileMenu"
          class="md:hidden p-2 rounded-md text-gray-700 hover:text-primary hover:bg-gray-50"
        >
          <i class="pi pi-bars text-xl"></i>
        </button>
      </div>

      <!-- Mobile Menu -->
      <div v-if="showMobileMenu" class="md:hidden border-t bg-white">
        <div class="px-2 pt-2 pb-3 space-y-1">
          <router-link
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            @click="closeMobileMenu"
            class="flex items-center space-x-2 px-3 py-2 rounded-md text-base font-medium"
            :class="isActive(item.path) ? 'bg-primary-50 text-primary' : 'text-gray-700 hover:text-primary hover:bg-gray-50'"
          >
            <i :class="item.icon"></i>
            <span>{{ item.label }}</span>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const showMobileMenu = ref(false)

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
</script>