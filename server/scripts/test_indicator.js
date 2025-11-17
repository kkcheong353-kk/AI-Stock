const path = require("path");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

// Import the getIndicator function
const { getIndicator } = require("../dist/dataflows/alpha_vantage_indicator");

async function testIndicator(indicator, symbol = "NVDA", date = "2025-11-03", lookBackDays = 30) {
    console.log(`\n🧪 Testing indicator: ${indicator}`);
    console.log(`📊 Parameters: symbol=${symbol}, date=${date}, lookBackDays=${lookBackDays}`);

    try {
        const startTime = Date.now();
        const result = await getIndicator(symbol, indicator, date, lookBackDays);
        const duration = Date.now() - startTime;

        console.log(`✅ SUCCESS (${duration}ms)`);
        console.log(`📄 Result preview (first 300 chars):`);
        const resultStr = typeof result === 'object' ? JSON.stringify(result, null, 2) : result;
        console.log(resultStr.substring(0, 300) + (resultStr.length > 300 ? "..." : ""));

        return true;
    } catch (error) {
        console.log(`❌ FAILED: ${error.message}`);
        return false;
    }
}

async function runTests() {
    console.log("🚀 Starting Alpha Vantage Indicator Tests");
    console.log("=".repeat(50));

    const testCases = [
        // Working indicators
        // "close_50_sma",
        // "close_200_sma",
        // "close_10_ema",
        // "rsi",
        "boll",
        // "boll_ub",
        // "boll_lb",
        // "atr",
        // "vwma",

        // Problematic indicators
        // "macd",
        // "macds",
        // "macdh",
    ];

    const results = [];

    for (const indicator of testCases) {
        const success = await testIndicator(indicator);
        results.push({ indicator, success });

        // Add a small delay between tests to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    console.log("\n" + "=".repeat(50));
    console.log("📊 Test Results Summary:");

    const successful = results.filter((r) => r.success);
    const failed = results.filter((r) => !r.success);

    console.log(`✅ Successful: ${successful.length}/${results.length}`);
    console.log(`❌ Failed: ${failed.length}/${results.length}`);

    if (failed.length > 0) {
        console.log("\n❌ Failed indicators:");
        failed.forEach(({ indicator }) => console.log(`   - ${indicator}`));
    }

    if (successful.length > 0) {
        console.log("\n✅ Successful indicators:");
        successful.forEach(({ indicator }) => console.log(`   - ${indicator}`));
    }

    console.log("\n🎯 Test completed!");
}

// Handle command line arguments
const args = process.argv.slice(2);
if (args.length > 0) {
    // Test specific indicator: node test_indicator.js macd
    const indicator = args[0];
    const symbol = args[1] || "NVDA";
    const date = args[2] || "2025-11-03";
    const lookBackDays = parseInt(args[3]) || 30;

    testIndicator(indicator, symbol, date, lookBackDays)
        .then(() => {
            process.exit(0);
        })
        .catch(() => {
            process.exit(1);
        });
} else {
    // Run all tests
    runTests()
        .then(() => {
            process.exit(0);
        })
        .catch(() => {
            process.exit(1);
        });
}
