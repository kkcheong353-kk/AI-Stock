// Alpha Vantage stock data functions
// Provides stock data through Alpha Vantage API

import { MarketContext } from "@/types";
import { getConfigValue } from "@/config";
import { makeApiRequest, filterCsvByDateRange } from "./alpha_vantage_common";

/**
 * Retrieves daily stock data from Alpha Vantage API.
 *
 * @param symbol - The stock symbol (e.g., "NVDA")
 * @param startDate - The start date in YYYY-MM-DD format
 * @param endDate - The end date in YYYY-MM-DD format
 * @param marketConfig - Market configuration object
 * @returns Promise resolving to an object with stock data
 *
 * Sample JSON response from Alpha Vantage API for TIME_SERIES_DAILY:
 * {
 *     "Meta Data": {
 *         "1. Information": "Daily Prices (open, high, low, close) and Volumes",
 *         "2. Symbol": "NVDA",
 *         "3. Last Refreshed": "2025-11-14",
 *         "4. Output Size": "Compact",
 *         "5. Time Zone": "US/Eastern"
 *     },
 *     "Time Series (Daily)": {
 *         "2025-11-14": {
 *             "1. open": "150.00",
 *             "2. high": "155.00",
 *             "3. low": "148.00",
 *             "4. close": "152.00",
 *             "5. volume": "1000000"
 *         },
 *         "2025-11-13": {
 *             "1. open": "149.00",
 *             "2. high": "153.00",
 *             "3. low": "147.00",
 *             "4. close": "151.00",
 *             "5. volume": "950000"
 *         }
 *     }
 * }
 *
 * Sample CSV response from Alpha Vantage API for TIME_SERIES_DAILY:
 * timestamp,open,high,low,close,volume
 * 2025-11-14,150.00,155.00,148.00,152.00,1000000
 * 2025-11-13,149.00,153.00,147.00,151.00,950000
 */
export async function getStock(symbol: string, startDate: string, endDate: string, market?: MarketContext): Promise<any> {
    console.log(`📊 Fetching stock data for ${symbol}`);

    // Parse dates to determine the range
    const today = new Date();

    // Choose outputsize based on whether the requested range is within the latest 100 days
    const daysFromTodayToStart = Math.floor((today.getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24));
    const outputsize = daysFromTodayToStart < 100 ? "compact" : "full";

    const dataFormatStock = await getConfigValue<string>("DATA_FORMAT_STOCK");
    const params = {
        symbol: symbol,
        outputsize: outputsize,
        datatype: dataFormatStock,
    };

    // Use free TIME_SERIES_DAILY endpoint instead of premium TIME_SERIES_DAILY_ADJUSTED
    if (dataFormatStock === "csv") {
        const csvData = await makeApiRequest("TIME_SERIES_DAILY", params);
        return filterCsvByDateRange(csvData, startDate, endDate);
    } else {
        // JSON format processing
        const jsonData = await makeApiRequest("TIME_SERIES_DAILY", params);
        console.log("raw jsonData"); //, jsonData);
        console.log(jsonData.substring(0, 1000) + (jsonData.length > 1000 ? "..." : ""));
        const parsedData = typeof jsonData === "string" ? JSON.parse(jsonData) : jsonData;

        // Parse JSON data and extract values for the date range
        const timeSeriesKey = "Time Series (Daily)";
        if (!parsedData[timeSeriesKey]) {
            throw new Error(`No time series data found for ${symbol}`);
        }

        const timeSeries = parsedData[timeSeriesKey];
        const startDt = new Date(startDate);
        const endDt = new Date(endDate);

        const resultData: Array<{ date: string; open: string; high: string; low: string; close: string; volume: string }> = [];

        for (const [dateStr, values] of Object.entries(timeSeries as Record<string, any>)) {
            const dateDt = new Date(dateStr);
            if (dateDt >= startDt && dateDt <= endDt) {
                resultData.push({
                    date: dateStr,
                    open: values["1. open"],
                    high: values["2. high"],
                    low: values["3. low"],
                    close: values["4. close"],
                    volume: values["5. volume"],
                });
            }
        }

        // Sort by date
        resultData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const resultObj = {
            symbol,
            data: resultData,
        };

        return resultObj;
    }
}

/**
 * Search for stocks using Alpha Vantage SYMBOL_SEARCH endpoint
 *
 * Sample Response:
 * {
 *     "bestMatches": [
 *         {
 *             "1. symbol": "TSCO.LON",
 *             "2. name": "Tesco PLC",
 *             "3. type": "Equity",
 *             "4. region": "United Kingdom",
 *             "5. marketOpen": "08:00",
 *             "6. marketClose": "16:30",
 *             "7. timezone": "UTC+00",
 *             "8. currency": "GBP",
 *             "9. matchScore": "0.7273"
 *         },
 *         ...
 *     ]
 * }
 */
export async function searchStocks(query: string, market?: MarketContext): Promise<any[]> {
    console.log(`🔎 Searching Alpha Vantage for: ${query}`);

    const params = {
        keywords: query,
    };

    try {
        const responseText = await makeApiRequest("SYMBOL_SEARCH", params);
        const data = JSON.parse(responseText);

        if (!data || !data["bestMatches"]) {
            return [];
        }

        return data["bestMatches"].map((match: any) => ({
            symbol: match["1. symbol"],
            name: match["2. name"],
            type: match["3. type"],
            market: match["4. region"], // Note: This region string (e.g. "United States") needs mapping to MarketType
            currency: match["8. currency"],
            score: parseFloat(match["9. matchScore"]),
        }));
    } catch (error) {
        console.error("Alpha Vantage Search Error:", error);
        return [];
    }
}
