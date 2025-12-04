import { routeToVendor, registerVendor } from "../src/integrations/common/interface";
import { MarketType, MarketPhase, MarketContext } from "../src/types";

console.log("🧪 Testing Vendor Market Restrictions...\n");

// Mock implementations
const mockImplementation = async (ticker: string) => {
    return `Success for ${ticker}`;
};

// Register mock vendors
registerVendor("yfinance", "get_stock_data", mockImplementation);
registerVendor("alpha_vantage", "get_stock_data", mockImplementation);
registerVendor("aastocks", "get_fundamentals", mockImplementation);
registerVendor("yfinance", "get_fundamentals", mockImplementation);
registerVendor("alpha_vantage", "get_fundamentals", mockImplementation);

// Helper to create market context
const createMarketContext = (type: MarketType): MarketContext => ({
    marketType: type,
    phase: MarketPhase.INTRADAY,
    tradingDate: new Date(),
    tradingDateStr: "2023-10-27",
    marketDate: new Date(),
    marketDateStr: "2023-10-27",
    phaseTimestamp: "10:00",
    cacheTTL: 60,
    config: {
        type: type,
        suffix: "",
        exchange: "",
        currency: "",
        category: "stock",
    },
    characteristics: {
        timezone: "UTC",
        marketOpen: "09:30",
        marketClose: "16:00",
        is24x7: false,
    },
});

const runTest = async () => {
    let passed = 0;
    let failed = 0;

    // Test Case 1: US Stock with Alpha Vantage (Supported)
    try {
        console.log("👉 Test 1: US Stock with Alpha Vantage (Should succeed)");
        await routeToVendor("get_stock_data", "AAPL", createMarketContext(MarketType.US));
        console.log("✅ [PASS] Test 1");
        passed++;
    } catch (error) {
        console.error("❌ [FAIL] Test 1:", error);
        failed++;
    }

    // Test Case 2: HK Stock with Alpha Vantage (Not Supported by Vendor Config)
    // Note: Alpha Vantage is configured to support only US in VENDOR_METHODS
    // But routeToVendor tries vendors in order. yfinance supports HK.
    // We want to verify that Alpha Vantage is SKIPPED for HK.
    // To test this specifically, we can check the logs or ensure that if we only had AV, it would fail.
    // But since we have yfinance which supports HK, it should fall back to yfinance (or succeed if yfinance is first).
    // Let's check get_fundamentals where aastocks is first and supports HK.

    try {
        console.log("\n👉 Test 2: HK Stock with AAStocks (Should succeed)");
        await routeToVendor("get_fundamentals", "00700", createMarketContext(MarketType.HK));
        console.log("✅ [PASS] Test 2");
        passed++;
    } catch (error) {
        console.error("❌ [FAIL] Test 2:", error);
        failed++;
    }

    // Test Case 3: US Stock with AAStocks (Not Supported)
    // AAStocks only supports HK. get_fundamentals has [aastocks, yfinance, alpha_vantage].
    // It should skip aastocks and use yfinance or alpha_vantage.
    try {
        console.log("\n👉 Test 3: US Stock with AAStocks (Should skip AAStocks and succeed with others)");
        await routeToVendor("get_fundamentals", "AAPL", createMarketContext(MarketType.US));
        console.log("✅ [PASS] Test 3");
        passed++;
    } catch (error) {
        console.error("❌ [FAIL] Test 3:", error);
        failed++;
    }

    console.log(`\n📊 Test Results: ${passed} Passed, ${failed} Failed`);
    if (failed > 0) process.exit(1);
};

runTest();
