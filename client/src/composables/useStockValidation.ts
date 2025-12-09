import { ref } from "vue";
import type { StockInput } from "@/types/stock";
import { useMarketConfig } from "@/composables/useMarketConfig";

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

        // Dynamic validation based on market config
        const { getMarketValidation } = useMarketConfig();
        const validation = getMarketValidation(input.market);

        if (validation) {
            try {
                const regex = new RegExp(validation.validationPattern, "i"); // Case insensitive
                if (!regex.test(symbol)) {
                    error.value = validation.validationMessage || `Invalid symbol format for ${input.market}`;
                    return false;
                }
            } catch (e) {
                console.warn(`Invalid regex pattern for market ${input.market}`, e);
                // Fallback: just check length
                if (symbol.length === 0) {
                    error.value = "Stock symbol is required";
                    return false;
                }
            }
        } else {
            // Fallback for unknown/unconfigured markets
            if (symbol.length === 0) {
                error.value = "Stock symbol is required";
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
