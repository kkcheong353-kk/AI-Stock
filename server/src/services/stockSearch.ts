import { routeToVendor } from "@/integrations/common/interface";
import { Stock } from "@/models/Stock";
import { MarketContext, MarketType } from "@/types";

export interface StockSearchResult {
    symbol: string;
    name: string;
    market: string;
    type: string;
    currency?: string;
    score?: number; // Optional relevance score
}

// Format Stock document to Search Result
const formatStockResult = (stock: any): StockSearchResult => ({
    symbol: stock.symbol,
    name: stock.name,
    market: stock.market,
    type: stock.type,
    currency: stock.currency,
});

export const searchStocks = async (query: string, market?: MarketContext): Promise<StockSearchResult[]> => {
    try {
        console.log(`🔍 Searching stocks for query: "${query}" in market: ${market?.marketType || "ALL"}`);

        // 1. Search in local database
        const localResults = await Stock.search(query, market?.marketType, 20);

        // If we have enough high-quality matches locally, return them
        // 5 is a heuristic number, we can adjust it
        if (localResults.length >= 5) {
            console.log(`✅ Found ${localResults.length} local matches`);
            return localResults.map(formatStockResult);
        }

        console.log(`⚠️ Low local matches (${localResults.length}), falling back to external API`);

        // 2. Fallback to external API (Hybrid Search)
        // Note: We need to make sure we are not calling this too frequently if we have rate limits
        let externalResults: StockSearchResult[] = [];
        try {
            // We use the generic "routeToVendor" which should handle specific logic
            // Ideally we need a standard interface for search_stocks to return StockSearchResult[]
            // Current routeToVendor returns "any", we might need to cast or transform
            const vendorResults = await routeToVendor("search_stocks", query, market);

            // Define supported markets (filtering external junk data)
            // Note: We need to match the normalized UPPERCASE format
            const SUPPORTED_MARKETS = new Set(["US", "HK", "CN", "TW", "JP", "KR", "SHH", "SZSE"]);

            if (Array.isArray(vendorResults)) {
                externalResults = vendorResults
                    .map((r: any) => ({
                        symbol: r.symbol,
                        name: r.name,
                        market: (r.market || market?.marketType || "").toUpperCase(), // Normalize to uppercase
                        type: (r.type || "stock").toLowerCase(), // Normalize to lowercase
                        currency: r.currency,
                    }))
                    .filter((stock) => {
                        // Filter: Must have market and be in supported list
                        // Also try to map common aliases if necessary, but here we expect vendor to return standard codes or we accepted them
                        // For now strictly filter by what we support
                        const isSupported = stock.market && SUPPORTED_MARKETS.has(stock.market);
                        // if (!isSupported) console.log(`Skipping unsupported market: ${stock.market} (${stock.symbol})`);
                        return isSupported;
                    });
            }
        } catch (vendorError) {
            console.warn("External API search failed:", vendorError);
            // Don't fail completely, just return what we have (even if empty local + failed external)
        }

        // 3. Merge results (prioritize local, then external, remove duplicates)
        const combinedResults = mergeResults(localResults.map(formatStockResult), externalResults);

        // 4. Async: Save new external finds to database
        if (externalResults.length > 0) {
            saveStocksToDatabase(externalResults).catch((err) => console.error("Failed to save background stocks:", err));
        }

        return combinedResults;
    } catch (error) {
        console.error("Error searching stocks:", error);
        return [];
    }
};

// Helper: Merge and deduplicate results
function mergeResults(local: StockSearchResult[], external: StockSearchResult[]): StockSearchResult[] {
    const symbolSet = new Set(local.map((s) => s.symbol));
    const merged = [...local];

    for (const item of external) {
        if (!symbolSet.has(item.symbol)) {
            merged.push(item);
            symbolSet.add(item.symbol);
        }
    }
    return merged;
}

// Helper: Save stocks to DB in background
async function saveStocksToDatabase(results: StockSearchResult[]) {
    // We only save valid results that have a market type (as it's required in our Schema)
    // External APIs might return results without explicit market, we might need to infer or skip
    // For now, simple upsert
    for (const result of results) {
        if (!result.market) continue; // Skip if market is unknown

        try {
            await Stock.findOneAndUpdate(
                { symbol: result.symbol, market: result.market },
                {
                    name: result.name,
                    // If we have more fields from external, we would populate them here
                    // Ideally pass a fuller object or fetch details later
                    type: result.type,
                    currency: result.currency || "USD", // Default fallback
                    exchange: "UNKNOWN", // Placeholder as APIs might not always give exchange code
                    dataSource: "api",
                    isActive: true,
                    lastSyncedAt: new Date(),
                    syncStatus: "success",
                    $inc: { searchCount: 1 }, // Increment popularity just for being found
                },
                { upsert: true, setDefaultsOnInsert: true }
            );
        } catch (err) {
            // Ignore duplicate key errors or validation if data is messy
            // console.warn(`Skipping save for ${result.symbol}:`, err);
        }
    }
}
