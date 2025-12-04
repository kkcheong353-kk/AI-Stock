export interface StockInput {
    symbol: string;
    market: string; // 'US' | 'HK' | 'CN'
    name?: string;
}

export interface StockSearchResult {
    symbol: string;
    name: string;
    market: string;
    type: string;
    currency?: string;
}
