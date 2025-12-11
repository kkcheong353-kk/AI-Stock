import { computed, watch } from "vue";
import { useMediaQuery } from "@vueuse/core";
import { useLocalSettings } from "./useLocalSettings";

/**
 * 主題管理 Composable
 * 負責處理 light/dark/system 主題切換邏輯
 * 主題設定儲存在 localStorage 中
 */
export function useTheme() {
    const { settings } = useLocalSettings();

    // 監聽系統主題偏好
    const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");

    // 計算實際是否為 dark mode
    const isDark = computed(() => {
        if (settings.value.theme === "dark") return true;
        if (settings.value.theme === "light") return false;
        return prefersDark.value; // system mode 跟隨系統設定
    });

    /**
     * 套用主題到 DOM
     * 添加 'dark' class (for Tailwind and PrimeVue)
     */
    const applyTheme = (dark: boolean) => {
        const root = document.documentElement;
        if (dark) {
            root.classList.add("dark");
        } else {
            root.classList.remove("dark");
        }
    };

    // 監聽主題變化並套用
    watch(
        isDark,
        (dark) => {
            applyTheme(dark);
        },
        { immediate: true }
    );

    /**
     * 初始化主題:從 localStorage 載入
     * 現在是同步操作,不需要 async
     */
    const initTheme = () => {
        // 主題已經從 localStorage 載入到 settings 中
        // watch 會自動套用主題到 DOM
        // 這個函式保留是為了向後相容
    };

    return {
        isDark,
        userTheme: computed(() => settings.value.theme),
        initTheme,
    };
}
