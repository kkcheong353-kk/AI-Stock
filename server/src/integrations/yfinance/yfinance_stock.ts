// Yahoo Finance Stock Data Implementation
// Retrieves historical stock data using yahoo-finance2

import { getConfigValue } from "@/config";
import { MarketContext } from "@/types";
import { getFromCache, setCache, formatDate, YahooFinanceDataNotFoundError, YahooFinanceError, yf } from "./yfinance_common";

// Define interface for the result object to match Alpha Vantage structure
export interface StockDataPoint {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

export interface StockDataResponse {
    symbol: string;
    data: StockDataPoint[];
}

export async function getStockData(symbol: string, startDate: string, endDate: string, market?: MarketContext, forceJson?: boolean): Promise<string | StockDataResponse> {
    const dataFormatStock = await getConfigValue<string>("DATA_FORMAT_STOCK");
    const cacheKey = `stock_${symbol}_${startDate}_${endDate}_${forceJson ? "json" : dataFormatStock}`;

    // 1. Check Cache
    const cachedData = await getFromCache<string | StockDataResponse>(cacheKey);
    if (cachedData) {
        return cachedData;
    }

    console.log(`📊 Fetching Yahoo Finance stock data for ${symbol} (${startDate} to ${endDate})`);

    try {
        // 2. Fetch Data
        // 重要發現：Yahoo Finance API 的 period2 參數不包含當天數據
        // 數據範圍是從 period1 到 period2 的前一天
        // 因此，將 period2 調整為 endDate + 1 天，以確保包含 endDate 當天的數據（如果可用）
        const adjustedEndDate = new Date(endDate);
        adjustedEndDate.setDate(adjustedEndDate.getDate() + 1);

        const queryOptions = {
            period1: startDate,
            period2: adjustedEndDate.toISOString().split("T")[0],
            // interval: '1d' // default
        };

        const result = (await yf.chart(symbol, queryOptions)) as any;

        const quotes = result.quotes as any[];

        if (!quotes || quotes.length === 0) {
            throw new YahooFinanceDataNotFoundError(symbol, `${startDate} to ${endDate}`);
        }

        // 3. Process Data
        // Filter out any data outside the range (just in case) and format
        // yahoo-finance2 returns data sorted by date usually, but good to ensure
        // console.log("Quotes:", JSON.stringify(quotes));

        // Map to standard format
        // Map to standard format
        const formattedData: StockDataPoint[] = quotes
            .filter((quote) => quote.date && typeof quote.open === "number" && typeof quote.high === "number" && typeof quote.low === "number" && typeof quote.close === "number")
            .map((quote) => ({
                date: formatDate(quote.date),
                open: quote.open,
                high: quote.high,
                low: quote.low,
                close: quote.close,
                volume: quote.volume || 0,
            }));

        // 過濾掉超出原始 endDate 的數據（因為我們調整了 period2）
        // 確保返回的數據範圍精確，不包含 endDate 之後的數據
        const endDateObj = new Date(endDate);
        const filteredData = formattedData.filter((quote) => new Date(quote.date) <= endDateObj);

        // 4. Return based on format
        const dataFormatStock = await getConfigValue<string>("DATA_FORMAT_STOCK");
        if (dataFormatStock === "csv" && !forceJson) {
            const header = "date,open,high,low,close,volume";
            const rows = filteredData.map((d) => `${d.date},${d.open.toFixed(2)},${d.high.toFixed(2)},${d.low.toFixed(2)},${d.close.toFixed(2)},${d.volume}`);
            const csvString = [header, ...rows].join("\n");

            setCache(cacheKey, csvString);
            return csvString;
        } else {
            // JSON format
            const response: StockDataResponse = {
                symbol: symbol,
                data: filteredData,
            };

            setCache(cacheKey, response);
            return response;
        }
    } catch (error: any) {
        if (error instanceof YahooFinanceError) {
            throw error;
        }
        // Handle yahoo-finance2 specific errors if needed
        if (error.message && error.message.includes("Not Found")) {
            throw new YahooFinanceDataNotFoundError(symbol);
        }

        console.error(`Yahoo Finance API Error for ${symbol}:`, error);
        throw new YahooFinanceError(`Failed to fetch stock data for ${symbol}: ${error.message}`);
    }
}
