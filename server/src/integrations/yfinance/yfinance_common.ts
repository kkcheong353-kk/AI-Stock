// Common utilities for Yahoo Finance integration
// Shared functions for API requests, caching, and data processing

import YahooFinance from "yahoo-finance2";
import { ENV } from "@/config";
import { format, parse, isValid } from "date-fns";

// 共享的 YahooFinance 實例
export const yf = new YahooFinance();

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
// General in-memory cache to avoid duplicate API requests
// Using 'any' for data to support various response types (JSON objects, arrays, etc.)
const apiCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_EXPIRY_MS = ENV.API_CACHE_EXPIRY_MS; // Default 5 minutes from ENV

function clearExpiredCache() {
    const now = Date.now();
    for (const [key, value] of apiCache.entries()) {
        if (now - value.timestamp > CACHE_EXPIRY_MS) {
            apiCache.delete(key);
        }
    }
}

// Periodic cleanup to prevent unbounded memory growth
// Run every 10 minutes
setInterval(clearExpiredCache, 10 * 60 * 1000);

/**
 * Check if cache has valid data for the given key
 */
export function getFromCache<T>(key: string): T | null {
    const cached = apiCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_EXPIRY_MS) {
        console.log(`🔄 Using cached data for ${key}`);
        return cached.data as T;
    } else if (cached) {
        // Expired
        apiCache.delete(key);
    }
    return null;
}

/**
 * Set data to cache
 */
export function setCache(key: string, data: any): void {
    apiCache.set(key, { data, timestamp: Date.now() });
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
