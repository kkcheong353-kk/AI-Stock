import { ref, computed, watch, onMounted } from "vue";
import { useMediaQuery } from "@vueuse/core";
import { useUserConfig } from "./useUserConfig";

/**
 * 主題管理 Composable
 * 負責處理 light/dark/system 主題切換邏輯
 */
export function useTheme() {
    const { getConfig } = useUserConfig();
    const userTheme = ref<"light" | "dark" | "system">("system");
    const isInitialized = ref(false);

    // 監聽系統主題偏好
    const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");

    // 計算實際是否為 dark mode
    const isDark = computed(() => {
        if (userTheme.value === "dark") return true;
        if (userTheme.value === "light") return false;
        return prefersDark.value; // system mode 跟隨系統設定
    });

    /**
     * 套用主題到 DOM
     * 同時添加 'dark' (for Tailwind) 和 'dark-mode' (for PrimeVue) class
     */
    const applyTheme = (dark: boolean) => {
        const root = document.documentElement;
        console.log("🎨 Applying theme:", dark ? "DARK" : "LIGHT", "to", root);
        if (dark) {
            root.classList.add("dark", "dark-mode");
        } else {
            root.classList.remove("dark", "dark-mode");
        }
        console.log("✅ Theme applied. Current classes:", root.className);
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
     * 初始化主題:從後端載入使用者偏好
     */
    const initTheme = async () => {
        try {
            const config = await getConfig();
            userTheme.value = config.theme || "system";
            isInitialized.value = true;
        } catch (error) {
            console.warn("Failed to load theme preference, using system default:", error);
            userTheme.value = "system";
            isInitialized.value = true;
        }
    };

    return {
        isDark,
        userTheme,
        isInitialized,
        initTheme,
    };
}
