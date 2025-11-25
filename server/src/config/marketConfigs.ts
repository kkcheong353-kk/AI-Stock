import { MarketType, MarketConfig } from "../types/market";

// Market configurations
export const MARKET_CONFIGS: Record<MarketType, MarketConfig> = {
    [MarketType.US]: {
        type: MarketType.US,
        suffix: "",
        exchange: "NYSE/NASDAQ",
        currency: "USD",
        category: "stock",
    },
    [MarketType.HK]: {
        type: MarketType.HK,
        suffix: ".HK",
        exchange: "HKEX",
        currency: "HKD",
        category: "stock",
    },
    [MarketType.CN]: {
        type: MarketType.CN,
        suffix: ".SZ/.SH",
        exchange: "SSE/SZSE",
        currency: "CNY",
        category: "stock",
    },
    [MarketType.COMMODITY]: {
        type: MarketType.COMMODITY,
        suffix: "",
        exchange: "COMEX/ICE",
        currency: "USD",
        category: "commodity",
    },
    [MarketType.CRYPTO]: {
        type: MarketType.CRYPTO,
        suffix: "",
        exchange: "Crypto Exchanges",
        currency: "USD",
        category: "crypto",
    },
};