// Alpha Vantage stock data functions
// Provides stock data through Alpha Vantage API

import { makeApiRequest, filterCsvByDateRange } from "./alpha_vantage_common";

export async function getStock(symbol: string, startDate: string, endDate: string): Promise<string> {
    // Parse dates to determine the range
    const startDt = new Date(startDate);
    const today = new Date();

    // Choose outputsize based on whether the requested range is within the latest 100 days
    const daysFromTodayToStart = Math.floor((today.getTime() - startDt.getTime()) / (1000 * 60 * 60 * 24));
    const outputsize = daysFromTodayToStart < 100 ? "compact" : "full";

    const params = {
        symbol: symbol,
        outputsize: outputsize,
        datatype: "csv",
    };

    // Use free TIME_SERIES_DAILY endpoint instead of premium TIME_SERIES_DAILY_ADJUSTED
    const csvData = await makeApiRequest("TIME_SERIES_DAILY", params);
    return filterCsvByDateRange(csvData, startDate, endDate);
}
