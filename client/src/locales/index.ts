import { createI18n } from "vue-i18n";
import zhTW from "./zh-TW";
import en from "./en";

// 建立 i18n 實例
const i18n = createI18n({
    legacy: false, // 使用 Composition API 模式
    locale: "zh-TW", // 預設語言
    fallbackLocale: "en", // 備用語言
    messages: {
        "zh-TW": zhTW,
        en: en,
    },
});

export default i18n;
