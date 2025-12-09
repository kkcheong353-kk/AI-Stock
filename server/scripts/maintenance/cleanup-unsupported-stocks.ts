/**
 * 清理腳本: 刪除未支援市場的股票資料
 *
 * 功能:
 * - 搜尋所有市場類型 (market) 不在支援列表中的股票
 * - 支援列表: US, HK, CN, TW, JP, KR, SHH, SZSE
 * - 執行物理刪除 (Hard Delete)
 *
 * 使用方式:
 * npx ts-node -r tsconfig-paths/register scripts/cleanup-unsupported-stocks.ts
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { Stock } from "../../src/models/Stock";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const SUPPORTED_MARKETS = ["US", "HK", "CN", "TW", "JP", "KR", "SHH", "SZSE"];

async function run() {
    console.log("🚀 Starting cleanup of unsupported stocks...\n");
    console.log("=".repeat(60));

    try {
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        console.log(`🔌 Connecting to database: ${mongoUri}`);
        await mongoose.connect(mongoUri);
        console.log("✅ Database connected\n");

        console.log(`📋 Supported Markets: ${SUPPORTED_MARKETS.join(", ")}`);

        // Count stocks to be deleted
        const count = await Stock.countDocuments({
            market: { $nin: SUPPORTED_MARKETS },
        });

        if (count > 0) {
            console.log(`\n⚠️ Found ${count} stocks from unsupported markets.`);

            // Optional: List some of them just to be sure (limit 5)
            const sample = await Stock.find({ market: { $nin: SUPPORTED_MARKETS } })
                .limit(5)
                .select("symbol market name");
            console.log("   Examples:", sample.map((s) => `${s.symbol} (${s.market})`).join(", "));

            // Perform deletion
            const result = await Stock.deleteMany({
                market: { $nin: SUPPORTED_MARKETS },
            });

            console.log(`\n🗑️ Deleted ${result.deletedCount} stocks.`);
        } else {
            console.log("\n✨ No unsupported stocks found. Database is clean.");
        }

        console.log("\n   ✅ Cleanup completed successfully");
    } catch (error: any) {
        console.error("\n❌ Execution failed:", error.message);
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
            console.log("\n🔌 Database connection closed");
        }
    }
}

run()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
