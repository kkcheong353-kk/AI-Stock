// Data vendor routing system - simplified version
// This provides a unified interface to route data requests to different vendors

export interface VendorFunction {
    (...args: any[]): Promise<any>;
}

import { MarketType } from "@/types";

interface VendorMethodConfig {
    vendors: string[];
    marketRestrictions?: Record<string, MarketType[]>;
}

// Mapping of methods to their vendor priority order (first in array = highest priority)
const VENDOR_METHODS: Record<string, VendorMethodConfig> = {
    // core_stock_apis
    get_stock_data: {
        vendors: ["yfinance", "alpha_vantage"],
        marketRestrictions: {
            alpha_vantage: [MarketType.US],
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    // technical_indicators
    get_indicators: {
        vendors: ["yfinance", "alpha_vantage"],
        marketRestrictions: {
            alpha_vantage: [MarketType.US],
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    // fundamental_data
    get_fundamentals: {
        vendors: ["aastocks", "yfinance", "alpha_vantage"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
            alpha_vantage: [MarketType.US],
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    get_balance_sheet: {
        vendors: ["aastocks", "yfinance", "alpha_vantage"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
            alpha_vantage: [MarketType.US],
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    get_cashflow: {
        vendors: ["aastocks", "yfinance", "alpha_vantage"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
            alpha_vantage: [MarketType.US],
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    get_income_statement: {
        vendors: ["aastocks", "yfinance", "alpha_vantage"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
            alpha_vantage: [MarketType.US],
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    get_financial_ratios: {
        vendors: ["aastocks"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
        },
    },
    get_dividend_history: {
        vendors: ["aastocks"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
        },
    },
    get_earnings_summary: {
        vendors: ["aastocks"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
        },
    },
    get_company_overview: {
        vendors: ["aastocks"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
        },
    },
    get_share_buyback: {
        vendors: ["aastocks"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
        },
    },
    // news_data
    get_news: {
        vendors: ["aastocks", "alpha_vantage", "google"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
            alpha_vantage: [MarketType.US],
            google: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    get_global_news: {
        vendors: ["aastocks", "alpha_vantage", "google"],
        marketRestrictions: {
            aastocks: [MarketType.HK],
            alpha_vantage: [MarketType.US],
            google: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    get_insider_sentiment: {
        vendors: ["local"],
    },
    get_insider_transactions: {
        vendors: ["yfinance"],
        marketRestrictions: {
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
        },
    },
    // search
    search_stocks: {
        vendors: ["yfinance", "alpha_vantage"],
        marketRestrictions: {
            yfinance: [MarketType.US, MarketType.HK, MarketType.CN],
            alpha_vantage: [MarketType.US],
        },
    },
};

import { formatSymbolForVendor, isVendorSupportedForMarket } from "./symbolUtils";
import { MarketContext } from "@/types";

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
export async function routeToVendor(methodName: string, ticker: string, market?: MarketContext, ...args: any[]): Promise<any> {
    const methodConfig = VENDOR_METHODS[methodName];

    if (!methodConfig) {
        throw new Error(`Method '${methodName}' not supported`);
    }

    const vendors = methodConfig.vendors;
    console.log(`🔄 Routing ${methodName} - Vendor order: [${vendors.join(" → ")}]`);

    // Try each vendor in priority order
    for (const vendorName of vendors) {
        // 1. Check global market support (via symbolUtils)
        if (market && !isVendorSupportedForMarket(vendorName, market.marketType)) {
            console.log(`⚠️ Skip ${vendorName}: unsupported market ${market.marketType} (global check)`);
            continue;
        }

        // 2. Check method-specific market restrictions
        if (market && methodConfig.marketRestrictions && methodConfig.marketRestrictions[vendorName]) {
            const allowedMarkets = methodConfig.marketRestrictions[vendorName];
            if (!allowedMarkets.includes(market.marketType)) {
                console.log(`⚠️ Skip ${vendorName}: unsupported market ${market.marketType} (method restriction)`);
                continue;
            }
        }

        // Check if vendor implementation is registered
        if (!VENDOR_IMPLEMENTATIONS[vendorName]?.[methodName]) {
            console.log(`⚠️ Vendor '${vendorName}' implementation not registered for method '${methodName}'`);
            continue;
        }

        // 格式化代碼
        const formattedTicker = market ? formatSymbolForVendor(ticker, market.marketType, vendorName) : ticker;

        console.log(`🔄 Attempting vendor '${vendorName}' for ${methodName} with ticker: ${formattedTicker}`);

        try {
            const result = await VENDOR_IMPLEMENTATIONS[vendorName][methodName](formattedTicker, ...args);
            console.log(`✅ SUCCESS: Vendor '${vendorName}' completed successfully`);
            return result;
        } catch (error) {
            console.warn(`⚠️ Vendor ${vendorName} failed for ${methodName}:`, error);
            continue;
        }
    }

    throw new Error(`All vendors failed for method: ${methodName}`);
}
