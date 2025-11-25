export enum MarketType {
    US = "US",
    HK = "HK",
    CN = "CN",
    COMMODITY = "COMMODITY",
    CRYPTO = "CRYPTO",
}

export interface MarketConfig {
    type: MarketType;
    suffix: string;
    exchange: string;
    currency: string;
    category: "stock" | "commodity" | "crypto";
}