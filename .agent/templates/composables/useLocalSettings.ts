import { ref, watch } from "vue";
import type { ILocalSettings } from "@/types/ILocalSettings";

/**
 * localStorage 鍵名常數
 */
const STORAGE_KEY = "tradingAgent_localSettings";

/**
 * 預設本地設定
 */
const DEFAULT_SETTINGS: ILocalSettings = {
    theme: "system",
    language: "zh-TW",
};

// 從 localStorage 讀取設定
const loadSettings = (): ILocalSettings => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            // 驗證資料結構
            return {
                theme: parsed.theme || DEFAULT_SETTINGS.theme,
                language: parsed.language || DEFAULT_SETTINGS.language,
            };
        }
    } catch (error) {
        console.warn("Failed to load local settings from localStorage:", error);
    }
    return { ...DEFAULT_SETTINGS };
};

// 儲存設定到 localStorage
const saveSettings = (settings: ILocalSettings) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
        console.error("Failed to save local settings to localStorage:", error);
    }
};

// 單例: 全域共享的 settings ref
const settings = ref<ILocalSettings>(loadSettings());

// 監聽設定變化,自動儲存到 localStorage
watch(
    settings,
    (newSettings) => {
        saveSettings(newSettings);
    },
    { deep: true }
);

/**
 * 本地設定管理 Composable
 * 負責管理儲存在 localStorage 的 UI 偏好設定 (theme, language)
 * 使用單例模式確保整個應用程式共享同一個 settings 實例
 */
export function useLocalSettings() {
    /**
     * 更新主題設定
     */
    const setTheme = (theme: ILocalSettings["theme"]) => {
        settings.value.theme = theme;
    };

    /**
     * 更新語言設定
     */
    const setLanguage = (language: ILocalSettings["language"]) => {
        settings.value.language = language;
    };

    /**
     * 重置為預設值
     */
    const resetSettings = () => {
        settings.value = { ...DEFAULT_SETTINGS };
    };

    return {
        settings,
        setTheme,
        setLanguage,
        resetSettings,
    };
}
