import { createApp } from "vue";
import { createPinia } from "pinia";
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura";
import "primeicons/primeicons.css";
import VueApexCharts from "vue3-apexcharts";
import Tooltip from "primevue/tooltip";
import ConfirmationService from "primevue/confirmationservice";
import ToastService from "primevue/toastservice";
import Toast from "primevue/toast";
import ConfirmDialog from "primevue/confirmdialog";
import i18n from "@/locales"; // 引入 i18n

// 引入全局樣式(包含 Tailwind CSS)
import "./assets/global.css";

import App from "@/App.vue";
import router from "@/router";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(i18n); // 註冊 i18n
app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            prefix: "p",
            darkModeSelector: ".dark-mode", // 啟用 dark mode selector
            cssLayer: false,
        },
    },
});
app.use(VueApexCharts);
app.use(ToastService);
app.use(ConfirmationService);
app.component("Toast", Toast); // Toast 需要全局註冊以配合 ToastService
app.component("ConfirmDialog", ConfirmDialog); // ConfirmDialog 全局註冊
app.directive("tooltip", Tooltip);

app.mount("#app");
