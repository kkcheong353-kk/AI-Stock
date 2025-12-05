import { formatSymbolForVendor } from "../src/integrations/common/symbolUtils";
import { MarketType } from "../src/types";

console.log("🧪 Testing Symbol Formatting Logic...\n");

const testCases = [
    {
        name: "US Stock + yfinance",
        symbol: "NVDA",
        market: MarketType.US,
        vendor: "yfinance",
        expected: "NVDA",
    },
    {
        name: "HK Stock + yfinance",
        symbol: "02628",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "2628.HK",
    },
    {
        name: "CN Stock + yfinance",
        symbol: "600519",
        market: MarketType.CN,
        vendor: "yfinance",
        expected: "600519.SS",
    },
    {
        name: "HK Stock + aastocks",
        symbol: "02628",
        market: MarketType.HK,
        vendor: "aastocks",
        expected: "02628",
    },
    {
        name: "US Stock + alpha_vantage",
        symbol: "AAPL",
        market: MarketType.US,
        vendor: "alpha_vantage",
        expected: "AAPL",
    },
    {
        name: "HK Stock with suffix + yfinance (Should clean and re-append)",
        symbol: "00700.HK",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "0700.HK", // Should also pad if needed, though 00700 is already 5 chars, wait. 00700 -> 700 -> 0700. Correct.
    },
    {
        name: "HK Stock with suffix + aastocks (Should clean)",
        symbol: "00700.HK",
        market: MarketType.HK,
        vendor: "aastocks",
        expected: "00700",
    },
    // New test cases for HK symbol padding
    {
        name: "HK Stock 5 digits with leading zeros (00005) -> 0005.HK",
        symbol: "00005",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "0005.HK",
    },
    {
        name: "HK Stock 5 digits (02628) -> 2628.HK",
        symbol: "02628",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "2628.HK",
    },
    {
        name: "HK Stock 5 digits no leading zero (21234) -> 21234.HK",
        symbol: "21234",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "21234.HK",
    },
    {
        name: "HK Stock single digit (5) -> 0005.HK",
        symbol: "5",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "0005.HK",
    },
    {
        name: "HK Stock 3 digits (700) -> 0700.HK",
        symbol: "700",
        market: MarketType.HK,
        vendor: "yfinance",
        expected: "0700.HK",
    },
];

let passed = 0;
let failed = 0;

testCases.forEach((test) => {
    const result = formatSymbolForVendor(test.symbol, test.market, test.vendor);
    if (result === test.expected) {
        console.log(`✅ [PASS] ${test.name}: ${test.symbol} -> ${result}`);
        passed++;
    } else {
        console.error(`❌ [FAIL] ${test.name}: Expected ${test.expected}, got ${result}`);
        failed++;
    }
});

console.log(`\n📊 Test Results: ${passed} Passed, ${failed} Failed`);

if (failed > 0) {
    process.exit(1);
}
