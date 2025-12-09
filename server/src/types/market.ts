// Deprecated: Use string directly, supported via DB configuration.
// Keeping these constants for backward compatibility where specific market logic exists.
export const MarketType = {
    US: "US",
    HK: "HK",
    CN: "CN",
    COMMODITY: "COMMODITY",
    CRYPTO: "CRYPTO",
} as const;

export type MarketType = string;

export enum MarketPhase {
    PRE_MARKET = "pre-market",
    INTRADAY = "intraday",
    POST_MARKET = "post-market",
    CLOSED = "closed",
}

export interface MarketConfig {
    type: MarketType;
    suffix: string;
    exchange: string;
    currency: string;
    category: "stock" | "commodity" | "crypto";
}

export interface MarketCharacteristics {
    timezone: string;
    preMarketStart?: string; // HH:MM
    marketOpen: string; // HH:MM
    marketClose: string; // HH:MM
    postMarketEnd?: string; // HH:MM
    is24x7: boolean;
}

export interface MarketContext {
    marketType: MarketType;
    phase: MarketPhase;
    tradingDate: Date;
    tradingDateStr: string;
    marketDate: Date;
    marketDateStr: string;
    phaseTimestamp: string; // Market time in "HH:mm" format (e.g., "09:45")
    cacheTTL: number;
    description?: string;
    config: MarketConfig; // Market configuration (suffix, exchange, currency, category)
    characteristics: MarketCharacteristics; // Market characteristics (timezone, hours, is24x7)
}
