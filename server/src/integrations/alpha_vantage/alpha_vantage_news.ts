import { MarketContext } from "@/types";
import { makeApiRequest, AlphaVantageRateLimitError, formatDatetimeForApi } from "./alpha_vantage_common";

/**
 * Returns live and historical market news & sentiment data from premier news outlets worldwide.
 * Covers stocks, cryptocurrencies, forex, and topics like fiscal policy, mergers & acquisitions, IPOs.
 */
export async function getNews(ticker: string, startDate: string, endDate: string, market?: MarketContext): Promise<string> {
    console.log(`📰 Fetching news for ${ticker}`);

    const params: Record<string, string> = {
        tickers: ticker,
        time_from: formatDatetimeForApi(startDate),
        time_to: formatDatetimeForApi(endDate),
        sort: "LATEST",
        limit: "50",
    };

    return makeApiRequest("NEWS_SENTIMENT", params);
}

/**
 * Returns global market news & sentiment data from premier news outlets worldwide.
 * Covers stocks, cryptocurrencies, forex, and topics like fiscal policy, mergers & acquisitions, IPOs.
 */
export async function getGlobalNews(currDate: string, lookBackDays: number = 7, limit: number = 5, market?: MarketContext): Promise<string> {
    const startDate = new Date(currDate);
    startDate.setDate(startDate.getDate() - lookBackDays);
    const startDateStr = startDate.toISOString().split("T")[0];

    const params: Record<string, string> = {
        time_from: formatDatetimeForApi(startDateStr),
        time_to: formatDatetimeForApi(currDate),
        sort: "LATEST",
        limit: limit.toString(),
    };

    return makeApiRequest("NEWS_SENTIMENT", params);
}

/**
 * Returns latest and historical insider transactions by key stakeholders.
 * Covers transactions by founders, executives, board members, etc.
 */
export async function getInsiderTransactions(symbol: string, market?: MarketContext): Promise<string> {
    const params: Record<string, string> = {
        symbol: symbol,
    };

    return makeApiRequest("INSIDER_TRANSACTIONS", params);
}
