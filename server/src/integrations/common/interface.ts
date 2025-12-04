// Data vendor routing system - simplified version
// This provides a unified interface to route data requests to different vendors

export interface VendorFunction {
    (...args: any[]): Promise<any>;
}

// Mapping of methods to their vendor priority order (first in array = highest priority)
const VENDOR_METHODS: Record<string, string[]> = {
    // core_stock_apis
    get_stock_data: ["yfinance", "alpha_vantage"], // "local"],
    // technical_indicators
    get_indicators: ["yfinance", "alpha_vantage"], // "local"],
    // fundamental_data
    get_fundamentals: ["aastocks", "yfinance", "alpha_vantage"], // "openai"],
    get_balance_sheet: ["aastocks", "yfinance", "alpha_vantage"], // "local"],
    get_cashflow: ["aastocks", "yfinance", "alpha_vantage"], // "local"],
    get_income_statement: ["aastocks", "yfinance", "alpha_vantage"], // "local"],
    get_financial_ratios: ["aastocks"],
    get_dividend_history: ["aastocks"],
    get_earnings_summary: ["aastocks"],
    get_company_overview: ["aastocks"],
    get_share_buyback: ["aastocks"],
    // news_data
    get_news: ["aastocks", "alpha_vantage", "google"], //, "local"],
    get_global_news: ["aastocks", "alpha_vantage", "google"], //, "local"],
    get_insider_sentiment: ["local"],
    get_insider_transactions: ["yfinance"], // "alpha_vantage", "local"],
};

// Vendor implementations registry
const VENDOR_IMPLEMENTATIONS: Record<string, Record<string, VendorFunction>> = {};

// Register a vendor implementation
export function registerVendor(vendorName: string, methodName: string, implementation: VendorFunction) {
    if (!VENDOR_IMPLEMENTATIONS[vendorName]) {
        VENDOR_IMPLEMENTATIONS[vendorName] = {};
    }
    VENDOR_IMPLEMENTATIONS[vendorName][methodName] = implementation;
}

// Main routing function - simplified version using VENDOR_METHODS priority order
export async function routeToVendor(methodName: string, ...args: any[]): Promise<any> {
    const vendors = VENDOR_METHODS[methodName];

    if (!vendors) {
        throw new Error(`Method '${methodName}' not supported`);
    }

    console.log(`🔄 Routing ${methodName} - Vendor order: [${vendors.join(" → ")}]`);

    // Try each vendor in priority order
    for (const vendorName of vendors) {
        // Check if vendor implementation is registered
        if (!VENDOR_IMPLEMENTATIONS[vendorName]?.[methodName]) {
            console.log(`⚠️ Vendor '${vendorName}' implementation not registered for method '${methodName}'`);
            continue;
        }

        console.log(`🔄 Attempting vendor '${vendorName}' for ${methodName}`);

        try {
            const result = await VENDOR_IMPLEMENTATIONS[vendorName][methodName](...args);
            console.log(`✅ SUCCESS: Vendor '${vendorName}' completed successfully`);
            return result;
        } catch (error) {
            console.warn(`⚠️ Vendor ${vendorName} failed for ${methodName}:`, error);
            continue;
        }
    }

    // If all vendors fail, throw an error
    throw new Error(`All vendors failed for method: ${methodName}`);
}
