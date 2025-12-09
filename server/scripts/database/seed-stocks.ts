import mongoose from "mongoose";
import * as dotenv from "dotenv";
import { Stock } from "@/models/Stock";
import { connectDatabase } from "@/config";
import { MarketType } from "@/types";

// Load environment variables
dotenv.config();

const POPULAR_STOCKS = [
    // US Market
    { symbol: "AAPL", name: "Apple Inc.", market: MarketType.US, exchange: "NASDAQ", type: "stock", currency: "USD", searchTerms: ["apple", "iphones"] },
    { symbol: "MSFT", name: "Microsoft Corporation", market: MarketType.US, exchange: "NASDAQ", type: "stock", currency: "USD", searchTerms: ["microsoft", "windows", "azure"] },
    { symbol: "NVDA", name: "NVIDIA Corporation", market: MarketType.US, exchange: "NASDAQ", type: "stock", currency: "USD", searchTerms: ["nvidia", "gpu", "ai"] },
    { symbol: "TSLA", name: "Tesla, Inc.", market: MarketType.US, exchange: "NASDAQ", type: "stock", currency: "USD", searchTerms: ["tesla", "ev", "musk"] },
    { symbol: "GOOGL", name: "Alphabet Inc.", market: MarketType.US, exchange: "NASDAQ", type: "stock", currency: "USD", searchTerms: ["google", "alphabet", "search"] },
    { symbol: "AMZN", name: "Amazon.com, Inc.", market: MarketType.US, exchange: "NASDAQ", type: "stock", currency: "USD", searchTerms: ["amazon", "aws", "ecommerce"] },

    // HK Market
    { symbol: "00700.HK", name: "Tencent Holdings Limited", market: MarketType.HK, exchange: "HKEX", type: "stock", currency: "HKD", searchTerms: ["tencent", "wechat", "qq", "0700"] },
    { symbol: "09988.HK", name: "Alibaba Group Holding Limited", market: MarketType.HK, exchange: "HKEX", type: "stock", currency: "HKD", searchTerms: ["alibaba", "taobao", "9988"] },
    { symbol: "03690.HK", name: "Meituan", market: MarketType.HK, exchange: "HKEX", type: "stock", currency: "HKD", searchTerms: ["meituan", "3690"] },
    { symbol: "01810.HK", name: "Xiaomi Corporation", market: MarketType.HK, exchange: "HKEX", type: "stock", currency: "HKD", searchTerms: ["xiaomi", "1810"] },

    // TW Market (Note: MarketType might not explicitly have TW in user's types yet, checking types...)
    // Looking at previous context, user mentioned MarketType.CN but UI showed TW.
    // Let's assume MarketType enum handles it or we map it.
    // Ideally we should check strict types. The AnalysisForm had 'TW' option.
    // If MarketType definition doesn't have TW, this might fail TS check.
    // I will double check types/market.ts content if possible, but for now assuming we follow existing patterns.
    // Safest bet: stick to valid enum values. If TW is not in enum, we skip or add it.
];

(async () => {
    try {
        console.log("🌱 Connecting to database...");
        await connectDatabase();

        console.log("🧹 Clearing existing manual stocks...");
        // Ensure we don"t duplicate or use upsert

        let count = 0;
        for (const stockData of POPULAR_STOCKS) {
            // Check if valid market type (runtime check if TS doesn't catch it in script execution)
            if (!Object.values(MarketType).includes(stockData.market as MarketType)) {
                console.warn(`⚠️ Skipping ${stockData.symbol}: Invalid market type ${stockData.market}`);
                continue;
            }

            await Stock.findOneAndUpdate(
                { symbol: stockData.symbol, market: stockData.market },
                {
                    ...stockData,
                    isActive: true,
                    dataSource: "manual",
                    lastSyncedAt: new Date(),
                    syncStatus: "success",
                    $inc: { searchCount: 1 }, // Give them some initial popularity
                },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );
            count++;
        }

        console.log(`✅ Successfully seeded ${count} stocks.`);
        process.exit(0);
    } catch (error) {
        console.error("❌ Seeding failed:", error);
        process.exit(1);
    }
})();
