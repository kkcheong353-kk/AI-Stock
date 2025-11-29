import { createApp } from "vue";
import { createPinia } from "pinia";
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura";
import "primeicons/primeicons.css";
import VueApexCharts from "vue3-apexcharts";
import Tooltip from "primevue/tooltip";
import ToastService from "primevue/toastservice";
import Toast from "primevue/toast";

// 引入全局樣式(包含 Tailwind CSS)
import "./assets/global.css";

import App from "@/App.vue";
import router from "@/router";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            prefix: "p",
            darkModeSelector: false,
            cssLayer: false,
        },
    },
});
app.use(VueApexCharts);
app.use(ToastService);
app.component("Toast", Toast); // Toast 需要全局註冊以配合 ToastService
app.directive("tooltip", Tooltip);

app.mount("#app");
