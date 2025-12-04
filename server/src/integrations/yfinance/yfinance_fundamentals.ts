// Yahoo Finance Fundamentals Implementation
// Retrieves balance sheet, cash flow, income statement, and insider transactions

import { getFromCache, setCache, YahooFinanceError, yf } from "./yfinance_common";

/**
 * Generic helper to fetch fundamental data using fundamentalsTimeSeries
 * Recommended over quoteSummary for financial statements since Nov 2024
 */
async function getFundamentalTimeSeries(symbol: string, module: string, period1?: string, period2?: string): Promise<any> {
    const cacheKey = `fund_ts_${symbol}_${module}_${period1 || 'latest'}_${period2 || 'latest'}`;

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
        const result = await yf.fundamentalsTimeSeries(symbol, options);
        setCache(cacheKey, result);
        return result;
    } catch (error: any) {
        console.error(`Error fetching ${module} for ${symbol}:`, error);
        throw new YahooFinanceError(`Failed to fetch ${module} for ${symbol}: ${error.message}`);
    }
}

/**
 * Generic helper to fetch fundamental data using quoteSummary
 * Supports fetching a single module or multiple modules (merged)
 */
async function getFundamentalData(symbol: string, query: string | string[], customCacheSuffix?: string): Promise<any> {
    const isArray = Array.isArray(query);
    const modules = isArray ? query : [query];
    const suffix = customCacheSuffix || (isArray ? modules.join("_") : query);
    const cacheKey = `fund_${symbol}_${suffix}`;

    const cached = await getFromCache(cacheKey);
    if (cached) return cached;

    try {
        const result = (await yf.quoteSummary(symbol, { modules: modules as any })) as any;

        let data;
        if (isArray) {
            // Merge all requested modules
            data = {};
            for (const m of modules) {
                Object.assign(data, result[m] || {});
            }
        } else {
            // Single module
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

export async function getBalanceSheet(symbol: string, freq: string = "quarterly"): Promise<any> {
    const tsModule = freq === "annual" ? "annual-balance-sheet" : "quarterly-balance-sheet";
    // Try fundamentalsTimeSeries first, fallback to quoteSummary if it fails
    try {
        return await getFundamentalTimeSeries(symbol, tsModule);
    } catch (error) {
        console.warn(`fundamentalsTimeSeries failed for ${tsModule}, falling back to quoteSummary:`, error);
        const quoteModule = freq === "annual" ? "balanceSheetHistory" : "balanceSheetHistoryQuarterly";
        return getFundamentalData(symbol, quoteModule);
    }
}

export async function getCashflow(symbol: string, freq: string = "quarterly"): Promise<any> {
    const tsModule = freq === "annual" ? "annual-cash-flow" : "quarterly-cash-flow";
    // Try fundamentalsTimeSeries first, fallback to quoteSummary if it fails
    try {
        return await getFundamentalTimeSeries(symbol, tsModule);
    } catch (error) {
        console.warn(`fundamentalsTimeSeries failed for ${tsModule}, falling back to quoteSummary:`, error);
        const quoteModule = freq === "annual" ? "cashflowStatementHistory" : "cashflowStatementHistoryQuarterly";
        return getFundamentalData(symbol, quoteModule);
    }
}

export async function getIncomeStatement(symbol: string, freq: string = "quarterly"): Promise<any> {
    const tsModule = freq === "annual" ? "annual-income-statement" : "quarterly-income-statement";
    // Try fundamentalsTimeSeries first, fallback to quoteSummary if it fails
    try {
        return await getFundamentalTimeSeries(symbol, tsModule);
    } catch (error) {
        console.warn(`fundamentalsTimeSeries failed for ${tsModule}, falling back to quoteSummary:`, error);
        const quoteModule = freq === "annual" ? "incomeStatementHistory" : "incomeStatementHistoryQuarterly";
        return getFundamentalData(symbol, quoteModule);
    }
}

export async function getFundamentals(symbol: string): Promise<any> {
    return getFundamentalData(symbol, ["summaryDetail", "defaultKeyStatistics", "financialData"], "overview");
}

export async function getInsiderTransactions(symbol: string): Promise<any> {
    return getFundamentalData(symbol, "insiderTransactions");
}
