// Simple yfinance connectivity test (plain JavaScript)
// Run with: node scripts/test/test-yfinance-fixed.js

async function testYFinance() {
    console.log("🧪 測試 Yahoo Finance API 連線狀況\n");
    console.log("=".repeat(60));

    try {
        // Import yahoo-finance2 using the lazy-load pattern from yfinance_common.ts
        const YahooFinance = require("yahoo-finance2").default;
        const yf = new YahooFinance();

        const symbol = "AAPL";
        console.log(`\n📋 測試符號: ${symbol}`);
        console.log(`🔍 正在獲取即時報價...\n`);

        // Test 1: Get quote
        const quote = await yf.quote(symbol);

        console.log("✅ API 連線成功!");
        console.log("-".repeat(60));
        console.log(`Symbol: ${quote.symbol}`);
        console.log(`Price:  $${quote.regularMarketPrice}`);
        console.log(`Change: ${quote.regularMarketChange} (${quote.regularMarketChangePercent?.toFixed(2)}%)`);
        console.log(`Volume: ${quote.regularMarketVolume?.toLocaleString()}`);
        console.log("-".repeat(60));

        // Test 2: Get historical data
        console.log(`\n🔍 正在獲取歷史數據 (最近 5 天)...\n`);

        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 5);

        const historical = await yf.chart(symbol, {
            period1: startDate.toISOString().split('T')[0],
            period2: endDate.toISOString().split('T')[0],
        });

        if (historical && historical.quotes && historical.quotes.length > 0) {
            console.log(`✅ 歷史數據獲取成功! 共 ${historical.quotes.length} 筆記錄`);
            console.log("-".repeat(60));
            console.log("最近 3 筆數據:");
            historical.quotes.slice(-3).forEach((q, i) => {
                const date = new Date(q.date).toISOString().split('T')[0];
                console.log(`  ${i + 1}. ${date} - Close: $${q.close?.toFixed(2)}, Volume: ${q.volume?.toLocaleString()}`);
            });
            console.log("-".repeat(60));
        } else {
            console.log("⚠️  歷史數據為空");
        }

        console.log("\n" + "=".repeat(60));
        console.log("✅ 所有測試通過! Yahoo Finance API 運作正常");
        console.log("=".repeat(60));

    } catch (error) {
        console.error("\n" + "=".repeat(60));
        console.error("❌ 測試失敗!");
        console.error("=".repeat(60));
        console.error("錯誤訊息:", error.message);
        if (error.code) console.error("錯誤代碼:", error.code);
        if (error.stack) console.error("\n堆疊追蹤:\n", error.stack);
        console.error("=".repeat(60));
        process.exit(1);
    }
}

// 執行測試
testYFinance();
