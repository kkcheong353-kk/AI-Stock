import { makeApiRequest, AlphaVantageRateLimitError } from "./alpha_vantage_common";
import { MarketContext } from "@/types";

/**
 * Validate Alpha Vantage API response and return parsed JSON
 * Throws error if response is empty or invalid
 */
function validateAndParseResponse(result: string, ticker: string, dataType: string): any {
    try {
        const parsed = JSON.parse(result);

        // Check if empty object
        if (Object.keys(parsed).length === 0) {
            throw new Error(`No ${dataType} data found for ${ticker}`);
        }

        // Check for Symbol field (indicates valid fundamentals data)
        if (dataType === "fundamentals" && !parsed.Symbol) {
            throw new Error(`No ${dataType} data found for ${ticker}`);
        }

        // Check for annual/quarterly reports (indicates valid financial statements)
        if (["balance sheet", "cash flow", "income statement"].includes(dataType)) {
            if (!parsed.annualReports && !parsed.quarterlyReports) {
                throw new Error(`No ${dataType} data found for ${ticker}`);
            }
        }

        return parsed;
    } catch (e) {
        if (e instanceof SyntaxError) {
            // Not JSON, return as string
            return result;
        }
        throw e;
    }
}

/**
 * Retrieve comprehensive fundamental data for a given ticker symbol using Alpha Vantage.
 */
export async function getFundamentals(ticker: string, market?: MarketContext): Promise<any> {
    console.log(`📊 Fetching fundamentals for ${ticker}`);

    const params: Record<string, string> = {
        symbol: ticker,
    };

    const result = await makeApiRequest("OVERVIEW", params);
    return validateAndParseResponse(result, ticker, "fundamentals");
}

/**
 * Retrieve balance sheet data for a given ticker symbol using Alpha Vantage.
 */
export async function getBalanceSheet(ticker: string, freq: string = "quarterly", currDate?: string, market?: MarketContext): Promise<any> {
    const params: Record<string, string> = {
        symbol: ticker,
    };

    const result = await makeApiRequest("BALANCE_SHEET", params);
    return validateAndParseResponse(result, ticker, "balance sheet");
}

/**
 * Retrieve cash flow statement data for a given ticker symbol using Alpha Vantage.
 */
export async function getCashflow(ticker: string, freq: string = "quarterly", currDate?: string, market?: MarketContext): Promise<any> {
    const params: Record<string, string> = {
        symbol: ticker,
    };

    const result = await makeApiRequest("CASH_FLOW", params);
    return validateAndParseResponse(result, ticker, "cash flow");
}

/**
 * Retrieve income statement data for a given ticker symbol using Alpha Vantage.
 */
export async function getIncomeStatement(ticker: string, freq: string = "quarterly", currDate?: string, market?: MarketContext): Promise<any> {
    const params: Record<string, string> = {
        symbol: ticker,
    };

    const result = await makeApiRequest("INCOME_STATEMENT", params);
    return validateAndParseResponse(result, ticker, "income statement");
}
