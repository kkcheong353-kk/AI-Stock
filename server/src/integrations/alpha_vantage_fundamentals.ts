import { makeApiRequest, AlphaVantageRateLimitError } from '@/integrations/alpha_vantage_common';

/**
 * Retrieve comprehensive fundamental data for a given ticker symbol using Alpha Vantage.
 */
export async function getFundamentals(ticker: string, marketConfig?: any): Promise<string> {
    console.log(`📊 Fetching fundamentals for ${ticker}`);

    const params: Record<string, string> = {
        symbol: ticker,
    };

    return await makeApiRequest('OVERVIEW', params);
}

/**
 * Retrieve balance sheet data for a given ticker symbol using Alpha Vantage.
 */
export async function getBalanceSheet(ticker: string, freq: string = 'quarterly', currDate?: string): Promise<string> {
    const params: Record<string, string> = {
        symbol: ticker,
    };

    return await makeApiRequest('BALANCE_SHEET', params);
}

/**
 * Retrieve cash flow statement data for a given ticker symbol using Alpha Vantage.
 */
export async function getCashflow(ticker: string, freq: string = 'quarterly', currDate?: string): Promise<string> {
    const params: Record<string, string> = {
        symbol: ticker,
    };

    return await makeApiRequest('CASH_FLOW', params);
}

/**
 * Retrieve income statement data for a given ticker symbol using Alpha Vantage.
 */
export async function getIncomeStatement(ticker: string, freq: string = 'quarterly', currDate?: string): Promise<string> {
    const params: Record<string, string> = {
        symbol: ticker,
    };

    return await makeApiRequest('INCOME_STATEMENT', params);
}