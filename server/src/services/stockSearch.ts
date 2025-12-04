import { routeToVendor } from "@/integrations/common/interface";
import { MarketContext } from "@/types";

export interface StockSearchResult {
    symbol: string;
    name: string;
    market: string;
    type: string;
    currency?: string;
}

export const searchStocks = async (query: string, market?: MarketContext): Promise<StockSearchResult[]> => {
    try {
        // Default to US market if not specified, or use the provided market context
        // For search, we might want to search across all supported markets if no specific market is provided
        // But routeToVendor requires a specific method.
        // We need a "search_stocks" method in VENDOR_METHODS.

        // Currently, we don't have a "search_stocks" method in VENDOR_METHODS.
        // We should add it in Phase 3.

        // For now, let's assume we use "get_stock_search" or similar.
        // But wait, the plan says "Create stockSearch.ts service".
        // It implies we need to implement the search logic here.

        // If we want to use routeToVendor, we need to register a search method.
        // Let's check if any vendor supports search.
        // Yahoo Finance has search. Alpha Vantage has search. AAStocks might have search.

        // Let's define a new method "search_stocks" in interface.ts first?
        // Or we can just implement it directly here if we want to keep it simple for now.
        // But the goal is standardization.

        // Let's try to use routeToVendor with a new method "search_stocks".
        // I need to update interface.ts to include "search_stocks".

        const results = await routeToVendor("search_stocks", query, market);
        return results;
    } catch (error) {
        console.error("Error searching stocks:", error);
        return [];
    }
};
