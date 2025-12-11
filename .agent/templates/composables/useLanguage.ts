import { watch } from "vue";
import { useI18n } from "vue-i18n";
import { useLocalSettings } from "./useLocalSettings";

/**
 * 語言管理 Composable
 * 負責同步 localStorage 語言設定與 vue-i18n
 */
export function useLanguage() {
    const { settings, setLanguage } = useLocalSettings();
    const i18n = useI18n();

    /**
     * 監聽語言變化,自動同步到 i18n
     * immediate: true 確保初始載入時也會設定語言
     */
    watch(
        () => settings.value.language,
        (newLanguage) => {
            i18n.locale.value = newLanguage;
        },
        { immediate: true }
    );

    /**
     * 初始化語言:從 localStorage 載入並套用到 i18n
     * 現在是同步操作,watch 會自動處理
     * 這個函式保留是為了向後相容
     */
    const initLanguage = () => {
        // 語言已經從 localStorage 載入到 settings 中
        // watch 會自動套用語言到 i18n
        // 這個函式保留是為了向後相容
    };

    /**
     * 切換語言
     */
    const changeLanguage = (language: "zh-TW" | "en-US") => {
        setLanguage(language);
    };

    return {
        currentLanguage: () => settings.value.language,
        changeLanguage,
        initLanguage,
    };
}
