import { ref } from "vue";
import type { ConfirmDialogOptions } from "@/components/ui/ConfirmationDialog.vue";

// 全域對話框實例引用
const dialogRef = ref<{ show: (opts: ConfirmDialogOptions) => void } | null>(null);

export function useConfirmDialog() {
    function setDialogRef(ref: any) {
        dialogRef.value = ref;
    }

    function confirm(options: ConfirmDialogOptions): Promise<boolean> {
        return new Promise((resolve) => {
            if (!dialogRef.value) {
                console.error("ConfirmationDialog not initialized");
                resolve(false);
                return;
            }

            const originalOnConfirm = options.onConfirm;
            const originalOnCancel = options.onCancel;

            dialogRef.value.show({
                ...options,
                onConfirm: async () => {
                    if (originalOnConfirm) {
                        await originalOnConfirm();
                    }
                    resolve(true);
                },
                onCancel: () => {
                    if (originalOnCancel) {
                        originalOnCancel();
                    }
                    resolve(false);
                },
            });
        });
    }

    return {
        confirm,
        setDialogRef,
    };
}
