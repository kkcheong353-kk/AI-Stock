// Common utilities for Alpha Vantage API
// Shared functions for API requests and data processing

import { ENV, getConfigValue } from "@/config";
import { ApiKeyManager } from "@/services/config/ApiKeyManager";

export async function getApiKey(): Promise<string> {
    try {
        const { key } = await ApiKeyManager.getNextApiKey("alphaVantage");
        return key;
    } catch (error) {
        // Fallback to ENV if configured (for migration/safety)
        if (ENV.ALPHA_VANTAGE_API_KEY) {
            return ENV.ALPHA_VANTAGE_API_KEY;
        }
        throw error;
    }
}

export class AlphaVantageRateLimitError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AlphaVantageRateLimitError";
    }
}

export class AlphaVantagePremiumEndpointError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AlphaVantagePremiumEndpointError";
    }
}

import { globalCache } from "../common/cache";

//#region Api Cache
// Use global cache instance shared across all integrations
// Keys are prefixed with "alpha_vantage:" to avoid collisions
//#endregion

export async function makeApiRequest(functionName: string, params: Record<string, string>): Promise<string> {
    // Generate a general cache key based on functionName and params
    const cacheKey = `alpha_vantage:${functionName}_${JSON.stringify(params)}`;

    // Check cache
    const cached = await globalCache.get(cacheKey);
    if (cached) {
        return cached;
    }

    // Proceed to make the API request
    // Create a copy of params to avoid modifying the original
    const apiParams = { ...params };
    apiParams.function = functionName;
    apiParams.apikey = await getApiKey();

    const baseUrl = await getConfigValue<string>("ALPHA_API_BASE_URL");
    const url = new URL(baseUrl);
    Object.entries(apiParams).forEach(([key, value]) => {
        url.searchParams.append(key, value);
    });

    console.log(`📡 Making Alpha Vantage API request: ${functionName}`);
    const response = await fetch(url.toString());
    const responseText = await response.text();

    if (!response.ok) {
        throw new Error(`Alpha Vantage API error: ${response.status} ${response.statusText}`);
    }

    // Cache the response
    globalCache.set(cacheKey, responseText);

    // Check for JSON errors
    try {
        const responseJson = JSON.parse(responseText);
        if (responseJson.Information) {
            const infoMessage = responseJson.Information.toLowerCase();
            if (infoMessage.includes("rate limit") || infoMessage.includes("api key")) {
                throw new AlphaVantageRateLimitError(`Alpha Vantage rate limit exceeded: ${responseJson.Information}`);
            }
            if (infoMessage.includes("premium endpoint") || infoMessage.includes("premium plans")) {
                throw new AlphaVantagePremiumEndpointError(`Alpha Vantage premium endpoint required: ${responseJson.Information}`);
            }
        }
    } catch (e) {
        if (!(e instanceof SyntaxError)) {
            throw e;
        }
        // Not JSON, that's fine
    }

    return responseText;
}

export function filterCsvByDateRange(csvData: string, startDate: string, endDate: string): string {
    if (!csvData || csvData.trim() === "") {
        return csvData;
    }

    try {
        // Parse CSV data (simple parsing, assuming first column is date)
        const lines = csvData.split("\n").filter((line) => line.trim());
        if (lines.length < 2) return csvData; // No data rows

        const headers = lines[0].split(",");
        const dataRows = lines.slice(1);

        // Parse start and end dates
        const startDt = new Date(startDate);
        const endDt = new Date(endDate);

        // Filter rows by date
        const filteredRows = dataRows.filter((row) => {
            const columns = row.split(",");
            if (columns.length === 0) return false;

            const dateStr = columns[0].trim();
            if (!dateStr) return false;

            try {
                const rowDate = new Date(dateStr);
                return rowDate >= startDt && rowDate <= endDt;
            } catch (e) {
                console.warn(`Warning: Could not parse date: ${dateStr}`);
                return false;
            }
        });

        // Sort filtered rows by date (ascending order: oldest to newest)
        filteredRows.sort((a, b) => {
            const dateA = new Date(a.split(",")[0].trim());
            const dateB = new Date(b.split(",")[0].trim());
            return dateA.getTime() - dateB.getTime();
        });

        // Reconstruct CSV
        return [headers.join(","), ...filteredRows].join("\n");
    } catch (error) {
        console.warn(`Warning: Failed to filter CSV data by date range: ${error}`);
        return csvData;
    }
}

/**
 * Convert various date formats to YYYYMMDDTHHMM format required by Alpha Vantage API.
 */
export function formatDatetimeForApi(dateInput: string | Date): string {
    if (typeof dateInput === "string") {
        // If already in correct format, return as-is
        if (dateInput.length === 13 && dateInput.includes("T")) {
            return dateInput;
        }
        // Try to parse common date formats
        // Check if it's YYYY-MM-DD format
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
            const dt = new Date(dateInput + "T00:00");
            if (isNaN(dt.getTime())) {
                throw new Error(`Invalid date format: ${dateInput}`);
            }
            return dt.getFullYear().toString() + (dt.getMonth() + 1).toString().padStart(2, "0") + dt.getDate().toString().padStart(2, "0") + "T0000";
        }
        // Check if it's YYYY-MM-DD HH:MM format
        if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(dateInput)) {
            const dt = new Date(dateInput.replace(" ", "T"));
            if (isNaN(dt.getTime())) {
                throw new Error(`Invalid date format: ${dateInput}`);
            }
            return (
                dt.getFullYear().toString() +
                (dt.getMonth() + 1).toString().padStart(2, "0") +
                dt.getDate().toString().padStart(2, "0") +
                "T" +
                dt.getHours().toString().padStart(2, "0") +
                dt.getMinutes().toString().padStart(2, "0")
            );
        }
        // For other formats, try general parsing
        const dt = new Date(dateInput);
        if (isNaN(dt.getTime())) {
            throw new Error(`Unsupported date format: ${dateInput}`);
        }
        return (
            dt.getFullYear().toString() +
            (dt.getMonth() + 1).toString().padStart(2, "0") +
            dt.getDate().toString().padStart(2, "0") +
            "T" +
            dt.getHours().toString().padStart(2, "0") +
            dt.getMinutes().toString().padStart(2, "0")
        );
    } else if (dateInput instanceof Date) {
        return (
            dateInput.getFullYear().toString() +
            (dateInput.getMonth() + 1).toString().padStart(2, "0") +
            dateInput.getDate().toString().padStart(2, "0") +
            "T" +
            dateInput.getHours().toString().padStart(2, "0") +
            dateInput.getMinutes().toString().padStart(2, "0")
        );
    } else {
        throw new Error(`Date must be string or Date object, got ${typeof dateInput}`);
    }
}
