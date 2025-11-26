import { MarketType, MarketConfig, MarketCharacteristics } from "@/types";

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
        suffix: ".SS",
        exchange: "SSE/SZSE",
        currency: "CNY",
        category: "stock",
    },
    [MarketType.COMMODITY]: {
        type: MarketType.COMMODITY,
        suffix: "",
        exchange: "GLOBAL",
        currency: "USD",
        category: "commodity",
    },
    [MarketType.CRYPTO]: {
        type: MarketType.CRYPTO,
        suffix: "-USD",
        exchange: "CRYPTO",
        currency: "USD",
        category: "crypto",
    },
};

export const MARKET_CHARACTERISTICS: Record<MarketType, MarketCharacteristics> = {
    [MarketType.US]: {
        timezone: "America/New_York",
        preMarketStart: "04:00",
        marketOpen: "09:30",
        marketClose: "16:00",
        postMarketEnd: "20:00",
        is24x7: false,
    },
    [MarketType.HK]: {
        timezone: "Asia/Hong_Kong",
        preMarketStart: "09:00",
        marketOpen: "09:30",
        marketClose: "16:00",
        postMarketEnd: "16:10", // HK post-market is short
        is24x7: false,
    },
    [MarketType.CN]: {
        timezone: "Asia/Shanghai",
        preMarketStart: "09:15",
        marketOpen: "09:30",
        marketClose: "15:00",
        is24x7: false,
    },
    [MarketType.COMMODITY]: {
        timezone: "America/New_York",
        marketOpen: "00:00",
        marketClose: "23:59",
        is24x7: true, // Simplified for now
    },
    [MarketType.CRYPTO]: {
        timezone: "UTC",
        marketOpen: "00:00",
        marketClose: "23:59",
        is24x7: true,
    },
};
