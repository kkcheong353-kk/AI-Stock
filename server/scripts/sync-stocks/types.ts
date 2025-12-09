export interface SyncResult {
    success: boolean;
    market: string;
    source: string;
    totalProcessed: number;
    successCount: number;
    failedCount: number;
    duration: number;
    error?: string;
}

export interface StockData {
    symbol: string;
    name: string;
    market: string;
    exchange: string;
    type: string;
    currency: string;
    dataSource: string;
    metadata?: {
        marketCap?: number;
        sector?: string;
        industry?: string;
        [key: string]: any;
    };
}
