const path = require("path");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

// Import the makeApiRequest function directly to inspect raw response
const { makeApiRequest } = require("../dist/dataflows/alpha_vantage_common");

async function testMacdRawResponse() {
    console.log("🔍 Testing MACD API raw response...");

    try {
        const data = await makeApiRequest("MACD", {
            symbol: "NVDA",
            interval: "daily",
            series_type: "close",
            datatype: "csv",
        });

        console.log("📄 Raw MACD API Response:");
        console.log("=".repeat(50));
        console.log(data);
        console.log("=".repeat(50));

        // Parse and analyze the response
        const lines = data.trim().split("\n");
        if (lines.length > 0) {
            console.log(`📊 Total lines: ${lines.length}`);
            console.log(`📋 Header: ${lines[0]}`);

            if (lines.length > 1) {
                console.log(`📋 Sample data line: ${lines[1]}`);
            }

            // Parse header
            const header = lines[0].split(",").map((col) => col.trim());
            console.log(`🔍 Parsed header columns:`, header);
        }
    } catch (error) {
        console.error("❌ Error:", error.message);
    }
}

testMacdRawResponse();
