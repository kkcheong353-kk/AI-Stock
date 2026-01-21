
// Simple Connectivity Test for Yahoo Finance
async function testConnection() {
    console.log("🧪 Starting simple connection test...");
    
    try {
        const yahooFinance = require("yahoo-finance2").default;
        
        const symbol = "AAPL";
        console.log(`📡 Fetching data for ${symbol}...`);
        
        const result = await yahooFinance.quote(symbol);
        
        console.log("✅ Connection Successful!");
        console.log("--------------------------------");
        console.log(`Symbol: ${result.symbol}`);
        console.log(`Price:  ${result.regularMarketPrice}`);
        console.log(`Time:   ${result.regularMarketTime}`);
        console.log("--------------------------------");
        
    } catch (error: any) {
        console.error("❌ Connection Failed!");
        console.error("Error details:", error.message);
        if (error.code) console.error("Error code:", error.code);
    }
}

testConnection();
