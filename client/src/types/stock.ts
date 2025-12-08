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

export interface Stock {
    _id: string;
    symbol: string;
    name: string;
    market: string; // 'US' | 'HK' | 'CN'
    type: string; // 'equity' | 'etf' | ...
    currency: string;
    region?: string;
    isActive: boolean;
    isPopular: boolean;
    searchCount: number;
    analysisCount: number;
    lastSyncedAt?: string;
    createdAt: string;
    updatedAt: string;
}
