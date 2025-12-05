import { ref } from "vue";
import type { StockInput } from "@/types/stock";

export function useStockValidation() {
    const error = ref<string | null>(null);

    const validateStock = (input: StockInput): boolean => {
        error.value = null;

        if (!input.symbol) {
            error.value = "Stock symbol is required";
            return false;
        }

        if (!input.market) {
            error.value = "Market is required";
            return false;
        }

        // Basic format validation based on market
        const symbol = input.symbol.toUpperCase();

        switch (input.market) {
            case "US":
                // US stocks: 1-5 letters
                if (!/^[A-Z]{1,5}$/.test(symbol)) {
                    error.value = "Invalid US stock symbol format (e.g., AAPL)";
                    return false;
                }
                break;
            case "HK":
                // HK stocks: 5 digits, optionally with .HK suffix
                // We allow 1-5 digits for input, but standard is 5 digits
                // Also allow .HK suffix if user types it manually
                if (!/^\d{1,5}(\.HK)?$/i.test(symbol)) {
                    error.value = "Invalid HK stock symbol format (e.g., 00700)";
                    return false;
                }
                break;
            case "CN":
                // CN stocks: 6 digits, optionally with .SS or .SZ suffix
                if (!/^\d{6}(\.(SS|SZ))?$/i.test(symbol)) {
                    error.value = "Invalid CN stock symbol format (e.g., 600519)";
                    return false;
                }
                break;
            default:
                // Unknown market, just check if symbol is not empty
                if (symbol.length === 0) {
                    error.value = "Invalid stock symbol";
                    return false;
                }
        }

        return true;
    };

    return {
        error,
        validateStock,
    };
}
