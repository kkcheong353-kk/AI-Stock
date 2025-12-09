export class SyncLogger {
    private context: string;

    constructor(context: string) {
        this.context = context;
    }

    info(message: string, data?: any) {
        console.log(`[${this.context}] ℹ️  ${message}`, data || "");
    }

    success(message: string, data?: any) {
        console.log(`[${this.context}] ✅ ${message}`, data || "");
    }

    warn(message: string, data?: any) {
        console.warn(`[${this.context}] ⚠️  ${message}`, data || "");
    }

    error(message: string, error?: any) {
        console.error(`[${this.context}] ❌ ${message}`, error || "");
    }

    progress(current: number, total: number, message?: string) {
        const percentage = ((current / total) * 100).toFixed(1);
        console.log(`[${this.context}] 📊 Progress: ${current}/${total} (${percentage}%) ${message || ""}`);
    }
}
