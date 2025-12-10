// Yahoo Finance Stock Data Implementation
// Retrieves historical stock data using yahoo-finance2

import { getConfigValue } from "@/config";
import { MarketContext } from "@/types";
import { getFromCache, setCache, formatDate, YahooFinanceDataNotFoundError, YahooFinanceError, getYf } from "./yfinance_common";

// Define interface for the result object to match Alpha Vantage structure
export interface StockDataPoint {
    date: string;
    open: number | null;
    high: number | null;
    low: number | null;
    close: number | null;
    volume: number | null;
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

        const result = (await getYf().chart(symbol, queryOptions)) as any;

        const quotes = result.quotes as any[];

        if (!quotes || quotes.length === 0) {
            throw new YahooFinanceDataNotFoundError(symbol, `${startDate} to ${endDate}`);
        }

        // 3. Process Data
        // Filter out any data outside the range (just in case) and format
        // yahoo-finance2 returns data sorted by date usually, but good to ensure
        // console.log("Quotes:", JSON.stringify(quotes));

        // Map to standard format
        // Allow nulls for non-trading days/holidays
        const formattedData: StockDataPoint[] = quotes.map((quote) => ({
            date: formatDate(quote.date),
            open: quote.open ?? null,
            high: quote.high ?? null,
            low: quote.low ?? null,
            close: quote.close ?? null,
            volume: quote.volume ?? null,
        }));

        // 過濾掉超出原始 endDate 的數據（因為我們調整了 period2）
        // 確保返回的數據範圍精確，不包含 endDate 之後的數據
        const endDateObj = new Date(endDate);
        const filteredData = formattedData.filter((quote) => new Date(quote.date) <= endDateObj);

        // 4. Return based on format
        const dataFormatStock = await getConfigValue<string>("DATA_FORMAT_STOCK");
        if (dataFormatStock === "csv" && !forceJson) {
            const header = "date,open,high,low,close,volume";
            const rows = filteredData.map((d) => {
                const open = d.open !== null ? d.open.toFixed(2) : "";
                const high = d.high !== null ? d.high.toFixed(2) : "";
                const low = d.low !== null ? d.low.toFixed(2) : "";
                const close = d.close !== null ? d.close.toFixed(2) : "";
                const volume = d.volume !== null ? d.volume : "";
                return `${d.date},${open},${high},${low},${close},${volume}`;
            });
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

/**
 * Search for stocks using Yahoo Finance API
 */
export async function searchStocks(query: string, market?: MarketContext): Promise<any[]> {
    console.log(`🔎 Searching Yahoo Finance for: ${query}`);

    try {
        const results = await getYf().search(query);

        if (!results || !results.quotes) {
            return [];
        }

        return results.quotes
            .filter((quote: any) => quote.isYahooFinance) // Filter out news etc if needed, though 'quotes' usually are instruments
            .map((quote: any) => ({
                symbol: quote.symbol,
                name: quote.shortname || quote.longname || quote.symbol,
                type: quote.quoteType,
                market: quote.exchange, // Provides exchange code like "NYQ", needs mapping if strictly used
                currency: null, // yf.search often doesn't return currency directly in simple quotes
                score: quote.score || 0,
            }));
    } catch (error) {
        console.error("Yahoo Finance Search Error:", error);
        return [];
    }
}
