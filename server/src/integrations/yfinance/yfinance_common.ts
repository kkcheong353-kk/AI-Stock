// Common utilities for Yahoo Finance integration
// Shared functions for API requests, caching, and data processing

import { format, parse, isValid } from "date-fns";
import { globalCache } from "../common/cache";

// 懶載入 YahooFinance 實例
let yfInstance: any = null;
export const getYf = () => {
    if (!yfInstance) {
        const YahooFinance = require("yahoo-finance2").default;
        yfInstance = new YahooFinance();
    }
    return yfInstance;
};

// Error Classes
export class YahooFinanceError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "YahooFinanceError";
    }
}

export class YahooFinanceDataNotFoundError extends YahooFinanceError {
    constructor(symbol: string, dateRange?: string) {
        super(`No data found for symbol '${symbol}'${dateRange ? ` in range ${dateRange}` : ""}`);
        this.name = "YahooFinanceDataNotFoundError";
    }
}

//#region Api Cache
// Use global cache instance shared across all integrations
// Keys are prefixed with "yfinance:" to avoid collisions

/**
 * Check if cache has valid data for the given key
 */
export async function getFromCache<T>(key: string): Promise<T | null> {
    return await globalCache.get(`yfinance:${key}`);
}

/**
 * Set data to cache
 */
export function setCache(key: string, data: any): void {
    globalCache.set(`yfinance:${key}`, data);
}
//#endregion

//#region Date Utils

/**
 * Format date to YYYY-MM-DD string
 */
export function formatDate(date: Date | string | number): string {
    if (typeof date === "string") {
        // Try to parse if it's a string
        const parsed = new Date(date);
        if (isValid(parsed)) {
            return format(parsed, "yyyy-MM-dd");
        }
        return date; // Return as is if parse fails (might already be formatted or invalid)
    }
    return format(new Date(date), "yyyy-MM-dd");
}

/**
 * Check if a date string is valid YYYY-MM-DD
 */
export function isValidDateStr(dateStr: string): boolean {
    const parsed = parse(dateStr, "yyyy-MM-dd", new Date());
    return isValid(parsed);
}

//#endregion
