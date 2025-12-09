// Test script for Google News Public API (JSON Output)
// Run with: npx ts-node -r tsconfig-paths/register scripts/test-google-news-json.ts

import { getNews, getGlobalNews } from "../../src/integrations/google/google_news";
import { globalCache } from "../../src/integrations/common/cache";

async function testPublicAPI() {
    console.log("🧪 Testing Google News Public API (JSON Output)\n");
    console.log("=".repeat(60));

    const today = new Date();
    const endDate = today.toISOString().split("T")[0];
    const startDate = new Date(today.setDate(today.getDate() - 3)).toISOString().split("T")[0];
    const currDate = endDate;

    // Test getNews (Company Specific)
    console.log("1️⃣ Testing getNews (Company: NVDA)...");
    try {
        const jsonResult = await getNews("NVDA", startDate, endDate);
        console.log("JSON Result:", jsonResult);

        // Verify JSON
        try {
            const parsed = JSON.parse(jsonResult);
            console.log(`✅ JSON Parse success. Type: ${Array.isArray(parsed) ? "Array" : typeof parsed}`);
            console.log(`📊 Item count: ${parsed.length}`);
            if (parsed.length > 0) {
                console.log(`📝 First Item:\n`, JSON.stringify(parsed[0], null, 2));
            }
        } catch (e) {
            console.error("❌ Failed to parse JSON result:", e);
            console.log("Raw output:", jsonResult.substring(0, 200) + "...");
        }
    } catch (error) {
        console.error("❌ getNews failed:", error);
    }

    console.log("\n" + "-".repeat(40) + "\n");

    // Test getNews (Chinese Query: 台積電)
    console.log("1️⃣.5️⃣ Testing getNews (Chinese: 台積電)...");
    try {
        const jsonResult = await getNews("台積電", startDate, endDate);
        console.log("JSON Result:", jsonResult);

        // Verify JSON
        try {
            const parsed = JSON.parse(jsonResult);
            console.log(`✅ JSON Parse success. Item count: ${parsed.length}`);
            if (parsed.length > 0) {
                console.log(`📝 First Item:\n`, JSON.stringify(parsed[0], null, 2));
            }
        } catch (e) {
            console.error("❌ Failed to parse JSON result:", e);
        }
    } catch (error) {
        console.error("❌ getNews (Chinese) failed:", error);
    }

    console.log("\n" + "-".repeat(40) + "\n");

    // Test getGlobalNews
    console.log("2️⃣ Testing getGlobalNews...");
    try {
        const jsonResult = await getGlobalNews(currDate, 7, 3);
        console.log("JSON Result:", jsonResult);

        // Verify JSON
        try {
            const parsed = JSON.parse(jsonResult);
            console.log(`✅ JSON Parse success. Type: ${Array.isArray(parsed) ? "Array" : typeof parsed}`);
            console.log(`📊 Item count: ${parsed.length}`);
            if (parsed.length > 0) {
                console.log(`📝 First Item:\n`, JSON.stringify(parsed[0], null, 2));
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

testPublicAPI();

globalCache.dispose();
