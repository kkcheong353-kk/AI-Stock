const { getMarketPhase } = require("../dist/utils/helpers");
const { MarketType, MarketPhase } = require("../dist/types/market");

function testMarketPhase(description, marketType, dateStr, expectedPhase, expectedTradingDate) {
    const date = new Date(dateStr);
    try {
        const result = getMarketPhase(marketType, date);
        const passed = result.phase === expectedPhase && result.tradingDate === expectedTradingDate;

        console.log(`[${passed ? "PASS" : "FAIL"}] ${description}`);
        if (!passed) {
            console.log(`  Expected: Phase=${expectedPhase}, TradingDate=${expectedTradingDate}`);
            console.log(`  Actual:   Phase=${result.phase}, TradingDate=${result.tradingDate}`);
            console.log(`  Details:  ${JSON.stringify(result)}`);
        }
    } catch (error) {
        console.log(`[FAIL] ${description} - Error: ${error.message}`);
    }
}

console.log("Starting Market Phase Verification (JS)...");

// US Market Tests (EST/EDT)
// Pre-market: 04:00 - 09:30
// Market Open: 09:30 - 16:00
// Post-market: 16:00 - 20:00

// 1. US Pre-market
testMarketPhase(
    "US Pre-market (08:00 NY)",
    MarketType.US,
    "2023-10-27T12:00:00Z", // 08:00 NY (EDT is UTC-4)
    MarketPhase.PRE_MARKET,
    "2023-10-27"
);

// 2. US Intraday
testMarketPhase(
    "US Intraday (10:00 NY)",
    MarketType.US,
    "2023-10-27T14:00:00Z", // 10:00 NY
    MarketPhase.INTRADAY,
    "2023-10-27"
);

// 3. US Post-market
testMarketPhase(
    "US Post-market (18:00 NY)",
    MarketType.US,
    "2023-10-27T22:00:00Z", // 18:00 NY
    MarketPhase.POST_MARKET,
    "2023-10-27"
);

// 4. US Closed (After Post-market)
testMarketPhase(
    "US Closed (22:00 NY)",
    MarketType.US,
    "2023-10-28T02:00:00Z", // 22:00 NY (Next day UTC, but same trading day logic for closed?)
    // Actually, logic says if > postMarketEnd, it's POST_MARKET/Closed
    MarketPhase.POST_MARKET,
    "2023-10-27"
);

// Crypto Market Tests (24/7)
// 5. Crypto (Always Intraday)
testMarketPhase("Crypto (Any time)", MarketType.CRYPTO, "2023-10-27T15:00:00Z", MarketPhase.INTRADAY, "2023-10-27");

console.log("Verification Complete.");
