import mongoose from "mongoose";
import { getMarketPhase } from "../utils/marketConfigHelper";
import { MarketSettings } from "../models/MarketSettings";
import { marketConfigService } from "../services/MarketConfigService";
import dotenv from "dotenv";

dotenv.config();

async function testMigration() {
    try {
        console.log("🔄 Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGODB_URI as string);
        console.log("✅ Connected to MongoDB");

        const count = await MarketSettings.countDocuments();
        console.log(`📊 Validating DB: Found ${count} MarketSettings documents`);

        if (count === 0) {
            console.log("⚠️ DB is empty, seeding partial test data...");
            // Create a dummy settings doc
            const defaultSettings = new MarketSettings({
                version: 1,
                lastUpdated: new Date(),
                markets: [
                    {
                        code: "US",
                        name: "US",
                        nameEn: "US",
                        enabled: true,
                        priority: 1,
                        tradingHours: { open: "09:30", close: "16:00", timezone: "America/New_York" },
                        currency: "USD",
                        exchanges: ["NASDAQ"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: { suffix: "", validationPattern: ".*", validationMessage: "", example: "AAPL" },
                    },
                    {
                        code: "HK",
                        name: "HK",
                        nameEn: "HK",
                        enabled: true,
                        priority: 2,
                        tradingHours: { open: "09:30", close: "16:00", timezone: "Asia/Hong_Kong" },
                        currency: "HKD",
                        exchanges: ["HKEX"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: { suffix: ".HK", validationPattern: ".*", validationMessage: "", example: "0700" },
                    },
                    {
                        code: "CRYPTO",
                        name: "Crypto",
                        nameEn: "Crypto",
                        enabled: true,
                        priority: 3,
                        tradingHours: { open: "00:00", close: "23:59", timezone: "UTC" },
                        currency: "USD",
                        exchanges: ["BINANCE"],
                        is24x7: true,
                        category: "crypto",
                        symbolConfig: { suffix: "-USD", validationPattern: ".*", validationMessage: "", example: "BTC-USD" },
                    },
                ],
            });
            await defaultSettings.save();
            console.log("✅ Seeded test data");

            // Refresh service cache manually just in case
            await marketConfigService.refreshCache();
        }

        console.log("\n🧪 Testing getMarketPhaseV2 (Database Driven):");

        const testCases = ["US", "HK", "CRYPTO"];

        for (const market of testCases) {
            console.log(`\n--- Testing ${market} ---`);
            const now = new Date();
            try {
                // Ensure cache is populated if not already
                if (marketConfigService.getCacheStats().cacheSize === 0) {
                    await marketConfigService.refreshCache();
                }

                const context = await getMarketPhase(market, now);
                console.log(`✅ Success for ${market}:`);
                console.log(`   Phase: ${context.phase}`);
                console.log(`   Config Type: ${context.config.type}`);
                console.log(`   Timezone: ${context.characteristics.timezone}`);
                console.log(`   Suffix: ${context.config.suffix}`);
            } catch (error: any) {
                console.error(`❌ Error testing ${market}:`, error.message);
                console.error(error);
            }
        }
    } catch (error) {
        console.error("Test failed:", error);
    } finally {
        await mongoose.disconnect();
        console.log("\n👋 Disconnected");
    }
}

testMigration();
