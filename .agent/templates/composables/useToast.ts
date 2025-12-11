import { ref } from "vue";

export interface ToastMessage {
    severity: "success" | "error" | "warning" | "info";
    summary?: string;
    detail?: string;
    life?: number;
}

// 全域 Toast 實例引用
const toastRef = ref<{
    addToast: (message: ToastMessage) => void;
    removeToast: (id: string) => void;
    clear: () => void;
} | null>(null);

export function useToast() {
    function setToastRef(ref: any) {
        toastRef.value = ref;
    }

    function success(summary: string, detail?: string, life = 3000) {
        if (!toastRef.value) {
            console.error("ToastNotification not initialized");
            return;
        }
        toastRef.value.addToast({
            severity: "success",
            summary,
            detail,
            life,
        });
    }

    function error(summary: string, detail?: string, life = 5000) {
        if (!toastRef.value) {
            console.error("ToastNotification not initialized");
            return;
        }
        toastRef.value.addToast({
            severity: "error",
            summary,
            detail,
            life,
        });
    }

    function warning(summary: string, detail?: string, life = 4000) {
        if (!toastRef.value) {
            console.error("ToastNotification not initialized");
            return;
        }
        toastRef.value.addToast({
            severity: "warning",
            summary,
            detail,
            life,
        });
    }

    function info(summary: string, detail?: string, life = 3000) {
        if (!toastRef.value) {
            console.error("ToastNotification not initialized");
            return;
        }
        toastRef.value.addToast({
            severity: "info",
            summary,
            detail,
            life,
        });
    }

    function add(message: ToastMessage) {
        if (!toastRef.value) {
            console.error("ToastNotification not initialized");
            return;
        }
        toastRef.value.addToast(message);
    }

    function clear() {
        if (!toastRef.value) {
            console.error("ToastNotification not initialized");
            return;
        }
        toastRef.value.clear();
    }

    return {
        success,
        error,
        warning,
        info,
        add,
        clear,
        setToastRef,
    };
}
