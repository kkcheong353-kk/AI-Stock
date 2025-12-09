// Test script for AAStocks News Integration
// Run with: npx ts-node -r tsconfig-paths/register scripts/test-aastocks-news.ts

import { getNews, getGlobalNews } from "../../src/integrations/aastocks/aastocks_news";
import { globalCache } from "../../src/integrations/common/cache";

async function testAAStocks() {
    console.log("🧪 Testing AAStocks News Integration\n");
    console.log("=".repeat(60));

    const today = new Date();
    const endDate = today.toISOString().split("T")[0];
    const startDate = new Date(today.setDate(today.getDate() - 3)).toISOString().split("T")[0];
    const currDate = endDate;

    // Test getNews (Company Specific)
    // 02628 - 中國人壽
    const ticker = "02628";
    console.log(`1️⃣ Testing getNews (Ticker: ${ticker})...`);
    try {
        const jsonResult = await getNews(ticker, startDate, endDate);

        // Verify JSON
        try {
            const parsed = JSON.parse(jsonResult);
            console.log(`✅ JSON Parse success. Type: ${Array.isArray(parsed) ? "Array" : typeof parsed}`);
            console.log(`📊 Item count: ${parsed.length}`);
            if (parsed.length > 0) {
                console.log(`📝 First Item:\n`, JSON.stringify(parsed[0], null, 2));

                // Check content
                if (parsed[0].content) {
                    console.log(`📄 Content Preview: ${parsed[0].content.substring(0, 100)}...`);
                } else {
                    console.warn(`⚠️ Content is missing for the first item`);
                }
            } else {
                console.warn("⚠️ No news found");
            }
        } catch (e) {
            console.error("❌ Failed to parse JSON result:", e);
            console.log("Raw output:", jsonResult.substring(0, 200) + "...");
        }
    } catch (error) {
        console.error("❌ getNews failed:", error);
    }

    console.log("\n" + "-".repeat(40) + "\n");

    // Test another ticker
    // 00700 - 騰訊控股
    const ticker2 = "00700";
    console.log(`2️⃣ Testing getNews (Ticker: ${ticker2})...`);
    try {
        const jsonResult = await getNews(ticker2, startDate, endDate);

        // Verify JSON
        try {
            const parsed = JSON.parse(jsonResult);
            console.log(`✅ JSON Parse success. Item count: ${parsed.length}`);
            if (parsed.length > 0) {
                console.log(`📝 First Item Title: ${parsed[0].title}`);
            }
        } catch (e) {
            console.error("❌ Failed to parse JSON result:", e);
        }
    } catch (error) {
        console.error("❌ getNews failed:", error);
    }

    console.log("\n" + "-".repeat(40) + "\n");

    // Test getGlobalNews
    console.log(`3️⃣ Testing getGlobalNews (Popular News)...`);
    try {
        const jsonResult = await getGlobalNews(currDate, 7, 10);

        // Verify JSON
        try {
            const parsed = JSON.parse(jsonResult);
            console.log(`✅ JSON Parse success. Type: ${Array.isArray(parsed) ? "Array" : typeof parsed}`);
            console.log(`📊 Item count: ${parsed.length}`);
            if (parsed.length > 0) {
                console.log(`📝 First Item:\n`, JSON.stringify(parsed[0], null, 2));

                // Check content
                if (parsed[0].content) {
                    console.log(`📄 Content Preview: ${parsed[0].content.substring(0, 100)}...`);
                }
            } else {
                console.warn("⚠️ No global news found");
            }
        } catch (e) {
            console.error("❌ Failed to parse JSON result:", e);
            console.log("Raw output:", jsonResult.substring(0, 200) + "...");
        }
    } catch (error) {
        console.error("❌ getGlobalNews failed:", error);
    }

    console.log("\n" + "=".repeat(60));
}

testAAStocks().then(() => {
    globalCache.dispose();
});
