// Test script for Google News internal methods (HTML vs RSS)
// Run with: npx ts-node -r tsconfig-paths/register scripts/test-google-news-methods.ts

import { getNewsFromHTML, getNewsFromRSS } from "../../src/integrations/google/google_news";
import { globalCache } from "../../src/integrations/common/cache";

async function testMethods() {
    console.log("🧪 Testing Google News Scraping Methods\n");
    console.log("=".repeat(60));

    const query = "NVDA";
    const today = new Date();
    const endDate = today.toISOString().split("T")[0];
    const startDate = new Date(today.setDate(today.getDate() - 3)).toISOString().split("T")[0];

    console.log(`📋 Parameters: Query="${query}", Start=${startDate}, End=${endDate}\n`);

    // Test HTML Scraping
    console.log("1️⃣ Testing HTML Scraping...");
    try {
        const startTime = Date.now();
        const htmlResults = await getNewsFromHTML(query, startDate, endDate);
        const duration = (Date.now() - startTime) / 1000;
        console.log(`✅ HTML Scraping success: ${htmlResults.length} results in ${duration.toFixed(2)}s`);
        if (htmlResults.length > 0) {
            console.log(`   Sample: ${htmlResults[0].title}`);
        }
    } catch (error) {
        console.error("❌ HTML Scraping failed:", error);
    }

    console.log("\n" + "-".repeat(40) + "\n");

    // Test RSS Feed
    console.log("2️⃣ Testing RSS Feed...");
    try {
        const startTime = Date.now();
        const rssResults = await getNewsFromRSS(query, startDate, endDate);
        const duration = (Date.now() - startTime) / 1000;
        console.log(`✅ RSS Feed success: ${rssResults.length} results in ${duration.toFixed(2)}s`);
        if (rssResults.length > 0) {
            console.log(`   Sample: ${rssResults[0].title}`);
        }
    } catch (error) {
        console.error("❌ RSS Feed failed:", error);
    }

    console.log("\n" + "=".repeat(60));
}

testMethods();
globalCache.dispose();