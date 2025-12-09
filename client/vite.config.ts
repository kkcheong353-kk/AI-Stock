import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";
import tailwindcss from "@tailwindcss/vite";
import Components from "unplugin-vue-components/vite";
import { PrimeVueResolver } from "unplugin-vue-components/resolvers";

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        tailwindcss(),
        vue(),
        // vueDevTools(),
        Components({
            resolvers: [PrimeVueResolver()],
            dts: "src/types/components.d.ts",
        }),
    ],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    // @ts-ignore
    test: {
        environment: "jsdom",
        globals: true,
    },
    build: {
        outDir: "../server/dist/public",
        emptyOutDir: true,
    },
});
