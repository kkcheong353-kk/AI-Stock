export interface MarketTradingHours {
    open: string;
    close: string;
    timezone: string;
    preMarketStart?: string;
    postMarketEnd?: string;
}

export interface MarketSymbolConfig {
    suffix: string;
    validationPattern: string;
    validationMessage: string;
    example: string;
}

export interface MarketUIConfig {
    severity: string;
    color?: string;
}

export interface MarketConfig {
    code: string;
    name: string;
    nameEn: string;
    enabled: boolean;
    priority: number;
    aliases: string[];
    tradingHours: MarketTradingHours;
    currency: string;
    exchanges: string[];
    is24x7: boolean;
    category: "stock" | "commodity" | "crypto";
    symbolConfig: MarketSymbolConfig;
    uiConfig?: MarketUIConfig;
    icon?: string;
    description?: string;
}
