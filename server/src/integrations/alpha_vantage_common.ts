// Common utilities for Alpha Vantage API
// Shared functions for API requests and data processing

const API_BASE_URL = "https://www.alphavantage.co/query";

// Configuration for data format (CSV or JSON)
export const DATA_FORMAT_INDICATOR = process.env.DATA_FORMAT_INDICATOR || "csv";  // Default to CSV for indicators
export const DATA_FORMAT_STOCK = process.env.DATA_FORMAT_STOCK || "csv";  // Default to CSV for stock data


export function getApiKey(): string {
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    if (!apiKey) {
        throw new Error("ALPHA_VANTAGE_API_KEY environment variable is not set.");
    }
    return apiKey;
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

//#region Api Cache
// General in-memory cache to avoid duplicate API requests
const apiCache = new Map<string, { data: string; timestamp: number }>();
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

function clearExpiredCache() {
    const now = Date.now();
    for (const [key, value] of apiCache.entries()) {
        if (now - value.timestamp > CACHE_EXPIRY_MS) {
            apiCache.delete(key);
        }
    }
}

// Periodic cleanup to prevent unbounded memory growth
setInterval(clearExpiredCache, 10 * 60 * 1000);
//#endregion

export async function makeApiRequest(functionName: string, params: Record<string, string>): Promise<string> {
    // Generate a general cache key based on functionName and params
    const cacheKey = `${functionName}_${JSON.stringify(params)}`;

    // Check cache and remove if expired
    const cached = apiCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < CACHE_EXPIRY_MS) {
        console.log(`🔄 Using cached data for ${functionName}`);
        return cached.data;
    } else if (cached) {
        // Expired, remove it
        apiCache.delete(cacheKey);
    }

    // Proceed to make the API request
    // Create a copy of params to avoid modifying the original
    const apiParams = { ...params };
    apiParams.function = functionName;
    apiParams.apikey = getApiKey();

    const url = new URL(API_BASE_URL);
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
    apiCache.set(cacheKey, { data: responseText, timestamp: Date.now() });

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
    if (typeof dateInput === 'string') {
        // If already in correct format, return as-is
        if (dateInput.length === 13 && dateInput.includes('T')) {
            return dateInput;
        }
        // Try to parse common date formats
        // Check if it's YYYY-MM-DD format
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
            const dt = new Date(dateInput + 'T00:00');
            if (isNaN(dt.getTime())) {
                throw new Error(`Invalid date format: ${dateInput}`);
            }
            return dt.getFullYear().toString() +
                   (dt.getMonth() + 1).toString().padStart(2, '0') +
                   dt.getDate().toString().padStart(2, '0') +
                   'T0000';
        }
        // Check if it's YYYY-MM-DD HH:MM format
        if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(dateInput)) {
            const dt = new Date(dateInput.replace(' ', 'T'));
            if (isNaN(dt.getTime())) {
                throw new Error(`Invalid date format: ${dateInput}`);
            }
            return dt.getFullYear().toString() +
                   (dt.getMonth() + 1).toString().padStart(2, '0') +
                   dt.getDate().toString().padStart(2, '0') +
                   'T' +
                   dt.getHours().toString().padStart(2, '0') +
                   dt.getMinutes().toString().padStart(2, '0');
        }
        // For other formats, try general parsing
        const dt = new Date(dateInput);
        if (isNaN(dt.getTime())) {
            throw new Error(`Unsupported date format: ${dateInput}`);
        }
        return dt.getFullYear().toString() +
               (dt.getMonth() + 1).toString().padStart(2, '0') +
               dt.getDate().toString().padStart(2, '0') +
               'T' +
               dt.getHours().toString().padStart(2, '0') +
               dt.getMinutes().toString().padStart(2, '0');
    } else if (dateInput instanceof Date) {
        return dateInput.getFullYear().toString() +
               (dateInput.getMonth() + 1).toString().padStart(2, '0') +
               dateInput.getDate().toString().padStart(2, '0') +
               'T' +
               dateInput.getHours().toString().padStart(2, '0') +
               dateInput.getMinutes().toString().padStart(2, '0');
    } else {
        throw new Error(`Date must be string or Date object, got ${typeof dateInput}`);
    }
}
