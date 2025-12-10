// Yahoo Finance Fundamentals Implementation
// Retrieves balance sheet, cash flow, income statement, and insider transactions
//
// API Strategy:
// - fundamentalsTimeSeries: New recommended API (Nov 2024+), but has schema validation issues
// - quoteSummary: Legacy API, reliable but deprecated for financial statements
// - Fallback mechanism: Try fundamentalsTimeSeries first, fallback to quoteSummary on failure
//
// Known Issues:
// - yahoo-finance2 v3.10.2 has schema validation problems with 'cash-flow' module
// - TYPE field returns 'UNKNOWN' instead of expected 'CASH_FLOW'
// - This affects fundamentalsTimeSeries API for cash flow data only

import { getFromCache, setCache, YahooFinanceError, getYf } from "./yfinance_common";

/**
 * Generic helper to fetch fundamental data using fundamentalsTimeSeries API
 *
 * This is the recommended API for financial statements since Nov 2024, offering:
 * - Better performance and more reliable data
 * - Structured time-series data with proper date ranges
 * - Support for quarterly/annual data types
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @param module - Module name: 'balance-sheet', 'financials', 'cash-flow', 'all'
 * @param period1 - Start date (YYYY-MM-DD), defaults to 2 years ago
 * @param period2 - End date (YYYY-MM-DD), optional
 * @param type - Data frequency: 'quarterly' or 'annual', defaults to 'quarterly'
 * @returns Promise resolving to array of financial statement objects
 * @throws YahooFinanceError if API call fails
 */
async function getFundamentalTimeSeries(symbol: string, module: string, period1?: string, period2?: string, type?: string): Promise<any> {
    const cacheKey = `fund_ts_${symbol}_${module}_${period1 || 'latest'}_${period2 || 'latest'}_${type || 'quarterly'}`;

    const cached = await getFromCache(cacheKey);
    if (cached) return cached;

    try {
        // For fundamentals, we typically want the most recent data
        // If no period1 provided, use a date from 2 years ago to get recent statements
        const defaultPeriod1 = period1 || new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const options: any = {
            module,
            period1: defaultPeriod1
        };
        if (period2) options.period2 = period2;
        if (type) options.type = type;
        const result = await getYf().fundamentalsTimeSeries(symbol, options);
        setCache(cacheKey, result);
        return result;
    } catch (error: any) {
        console.error(`Error fetching ${module} for ${symbol}:`, error);
        throw new YahooFinanceError(`Failed to fetch ${module} for ${symbol}: ${error.message}`);
    }
}

/**
 * Generic helper to fetch fundamental data using quoteSummary API
 *
 * This is the legacy API that was used before fundamentalsTimeSeries.
 * Still reliable for most data types, but deprecated for financial statements.
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @param query - Single module name or array of module names to fetch
 * @param customCacheSuffix - Optional custom suffix for cache key when using arrays
 * @returns Promise resolving to financial data object(s)
 * @throws YahooFinanceError if API call fails
 */
async function getFundamentalData(symbol: string, query: string | string[], customCacheSuffix?: string): Promise<any> {
    const isArray = Array.isArray(query);
    const modules = isArray ? query : [query];
    const suffix = customCacheSuffix || (isArray ? modules.join("_") : query);
    const cacheKey = `fund_${symbol}_${suffix}`;

    const cached = await getFromCache(cacheKey);
    if (cached) return cached;

    try {
        const result = (await getYf().quoteSummary(symbol, { modules: modules as any })) as any;

        let data;
        if (isArray) {
            // Merge all requested modules into a single object
            data = {};
            for (const m of modules) {
                Object.assign(data, result[m] || {});
            }
        } else {
            // Single module - return the specific module data
            data = result[query as string];
            if (!data) {
                throw new Error(`No data found for module ${query}`);
            }
        }

        setCache(cacheKey, data);
        return data;
    } catch (error: any) {
        console.error(`Error fetching fundamentals for ${symbol}:`, error);
        throw new YahooFinanceError(`Failed to fetch fundamentals for ${symbol}: ${error.message}`);
    }
}

/**
 * Get balance sheet data for a stock symbol
 *
 * Uses fundamentalsTimeSeries API with fallback to quoteSummary.
 * Returns quarterly or annual balance sheet data.
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @param freq - Frequency: 'quarterly' or 'annual', defaults to 'quarterly'
 * @returns Promise resolving to balance sheet data array
 * @throws YahooFinanceError if both APIs fail
 */
export async function getBalanceSheet(symbol: string, freq: string = "quarterly"): Promise<any> {
    const tsModule = "balance-sheet";
    const tsType = freq === "annual" ? "annual" : "quarterly";
    // Try fundamentalsTimeSeries first, fallback to quoteSummary if it fails
    try {
        return await getFundamentalTimeSeries(symbol, tsModule, undefined, undefined, tsType);
    } catch (error) {
        console.warn(`fundamentalsTimeSeries failed for ${tsModule}, falling back to quoteSummary:`, error);
        const quoteModule = freq === "annual" ? "balanceSheetHistory" : "balanceSheetHistoryQuarterly";
        return getFundamentalData(symbol, quoteModule);
    }
}

/**
 * Get cash flow statement data for a stock symbol
 *
 * Due to yahoo-finance2 library schema validation issues with 'cash-flow' module,
 * this function uses quoteSummary API as the primary method.
 *
 * Known Issue: fundamentalsTimeSeries 'cash-flow' module returns TYPE='UNKNOWN'
 * instead of expected TYPE='CASH_FLOW', causing schema validation failure.
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @param freq - Frequency: 'quarterly' or 'annual', defaults to 'quarterly'
 * @returns Promise resolving to cash flow data object
 * @throws YahooFinanceError if API call fails
 */
export async function getCashflow(symbol: string, freq: string = "quarterly"): Promise<any> {
    // For cash flow, fundamentalsTimeSeries has schema validation issues
    // Use quoteSummary as the primary method for now
    const quoteModule = freq === "annual" ? "cashflowStatementHistory" : "cashflowStatementHistoryQuarterly";
    return getFundamentalData(symbol, quoteModule);
}

/**
 * Get income statement data for a stock symbol
 *
 * Uses fundamentalsTimeSeries API with fallback to quoteSummary.
 * Returns quarterly or annual income statement data.
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @param freq - Frequency: 'quarterly' or 'annual', defaults to 'quarterly'
 * @returns Promise resolving to income statement data array
 * @throws YahooFinanceError if both APIs fail
 */
export async function getIncomeStatement(symbol: string, freq: string = "quarterly"): Promise<any> {
    const tsModule = "financials";
    const tsType = freq === "annual" ? "annual" : "quarterly";
    // Try fundamentalsTimeSeries first, fallback to quoteSummary if it fails
    try {
        return await getFundamentalTimeSeries(symbol, tsModule, undefined, undefined, tsType);
    } catch (error) {
        console.warn(`fundamentalsTimeSeries failed for ${tsModule}, falling back to quoteSummary:`, error);
        const quoteModule = freq === "annual" ? "incomeStatementHistory" : "incomeStatementHistoryQuarterly";
        return getFundamentalData(symbol, quoteModule);
    }
}

/**
 * Get comprehensive fundamental overview data for a stock symbol
 *
 * Combines multiple quoteSummary modules into a single overview object.
 * Includes summary details, key statistics, and financial data.
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @returns Promise resolving to merged fundamental data object
 * @throws YahooFinanceError if API call fails
 */
export async function getFundamentals(symbol: string): Promise<any> {
    return getFundamentalData(symbol, ["summaryDetail", "defaultKeyStatistics", "financialData"], "overview");
}

/**
 * Get insider transactions data for a stock symbol
 *
 * Retrieves information about insider buying/selling activities.
 *
 * @param symbol - Stock symbol (e.g., 'AAPL', 'GOOGL')
 * @returns Promise resolving to insider transactions data
 * @throws YahooFinanceError if API call fails
 */
export async function getInsiderTransactions(symbol: string): Promise<any> {
    return getFundamentalData(symbol, "insiderTransactions");
}
