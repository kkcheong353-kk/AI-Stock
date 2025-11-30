// Yahoo Finance Fundamentals Implementation
// Retrieves balance sheet, cash flow, income statement, and insider transactions
// Yahoo Finance Fundamentals Implementation
// Retrieves balance sheet, cash flow, income statement, and insider transactions

import yahooFinance from "yahoo-finance2";
import { getFromCache, setCache, YahooFinanceError } from "./yfinance_common";

/**
 * Generic helper to fetch fundamental data using quoteSummary
 * Supports fetching a single module or multiple modules (merged)
 */
async function getFundamentalData(symbol: string, query: string | string[], customCacheSuffix?: string): Promise<any> {
    const isArray = Array.isArray(query);
    const modules = isArray ? query : [query];
    const suffix = customCacheSuffix || (isArray ? modules.join("_") : query);
    const cacheKey = `fund_${symbol}_${suffix}`;

    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    try {
        const result = (await yahooFinance.quoteSummary(symbol, { modules: modules as any })) as any;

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
    const module = freq === "annual" ? "balanceSheetHistory" : "balanceSheetHistoryQuarterly";
    return getFundamentalData(symbol, module);
}

export async function getCashflow(symbol: string, freq: string = "quarterly"): Promise<any> {
    const module = freq === "annual" ? "cashflowStatementHistory" : "cashflowStatementHistoryQuarterly";
    return getFundamentalData(symbol, module);
}

export async function getIncomeStatement(symbol: string, freq: string = "quarterly"): Promise<any> {
    const module = freq === "annual" ? "incomeStatementHistory" : "incomeStatementHistoryQuarterly";
    return getFundamentalData(symbol, module);
}

export async function getFundamentals(symbol: string): Promise<any> {
    return getFundamentalData(symbol, ["summaryDetail", "defaultKeyStatistics", "financialData"], "overview");
}

export async function getInsiderTransactions(symbol: string): Promise<any> {
    return getFundamentalData(symbol, "insiderTransactions");
}
