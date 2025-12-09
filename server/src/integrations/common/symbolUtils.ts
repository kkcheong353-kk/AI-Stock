// Vendor 支援的市場類型配置
export const VENDOR_MARKET_SUPPORT: Record<string, string[]> = {
    yfinance: ["US", "HK", "CN"],
    alpha_vantage: ["US"],
    aastocks: ["HK"],
    google: ["US", "HK", "CN"],
};

// Vendor 代碼格式化規則
export function formatSymbolForVendor(symbol: string, marketType: string, vendor: string): string {
    // 移除可能已存在的市場後綴
    const cleanSymbol = symbol.replace(/\.(HK|SS|SZ|US)$/i, "");

    switch (vendor) {
        case "yfinance":
            if (marketType === "HK") {
                // HK stocks: Pad to at least 4 digits (e.g., 5 -> 0005, 700 -> 0700)
                // If already 5 digits (e.g., 21234), keep as is.
                // Remove leading zeros first to handle cases like "00005" correctly
                const numericSymbol = parseInt(cleanSymbol, 10).toString();
                const paddedSymbol = numericSymbol.length < 4 ? numericSymbol.padStart(4, "0") : numericSymbol;
                return `${paddedSymbol}.HK`;
            }
            if (marketType === "CN") return `${cleanSymbol}.SS`; // 上海交易所
            return cleanSymbol; // US 不加後綴

        case "alpha_vantage":
        case "aastocks":
        case "google":
            return cleanSymbol; // 這些 vendor 都不需要後綴

        default:
            return cleanSymbol;
    }
}

// 檢查 vendor 是否支援特定市場
export function isVendorSupportedForMarket(vendor: string, marketType: string): boolean {
    const supportedMarkets = VENDOR_MARKET_SUPPORT[vendor];
    return supportedMarkets ? supportedMarkets.includes(marketType) : false;
}
