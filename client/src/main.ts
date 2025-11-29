import { createApp } from "vue";
import { createPinia } from "pinia";
import PrimeVue from "primevue/config";
import Aura from "@primevue/themes/aura";
import "primeicons/primeicons.css";
import VueApexCharts from "vue3-apexcharts";
import Tooltip from "primevue/tooltip";
import ToastService from "primevue/toastservice";
import Toast from "primevue/toast";
import InputText from "primevue/inputtext";
import Password from "primevue/password";
import Button from "primevue/button";
import Divider from "primevue/divider";

// 引入全局樣式（包含 Tailwind CSS）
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
app.component("Toast", Toast);
app.component("InputText", InputText);
app.component("Password", Password);
app.component("Button", Button);
app.component("Divider", Divider);
app.directive("tooltip", Tooltip);

app.mount("#app");
