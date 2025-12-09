import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { Stock } from "../src/models/Stock";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const normalizeStocks = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        console.log(`🔌 Connecting to database: ${mongoUri}`);
        await mongoose.connect(mongoUri);
        console.log("✅ Database connected");

        const stocks = await Stock.find({});
        console.log(`📊 Found ${stocks.length} stocks to check.`);

        let updatedCount = 0;

        for (const stock of stocks) {
            let isModified = false;

            // 1. Normalize Market to UPPERCASE
            if (stock.market && stock.market !== stock.market.toUpperCase()) {
                console.log(`   - Market: ${stock.market} -> ${stock.market.toUpperCase()} (${stock.symbol})`);
                stock.market = stock.market.toUpperCase() as any;
                isModified = true;
            }

            // 2. Normalize Type to lowercase
            if (stock.type && stock.type !== stock.type.toLowerCase()) {
                console.log(`   - Type: ${stock.type} -> ${stock.type.toLowerCase()} (${stock.symbol})`);
                stock.type = stock.type.toLowerCase();
                isModified = true;
            }

            // 3. Map common variations if needed (e.g. 'equity' is standard, but if we have 'stock' mixed in, we might want to standardize that too, but purely case first)
            // User specifically complained about mixed case "不要又小寫又大寫".

            if (isModified) {
                await stock.save();
                updatedCount++;
            }
        }

        console.log(`\n🎉 Normalization complete. Updated ${updatedCount} stocks.`);
    } catch (error) {
        console.error("❌ Error during normalization:", error);
    } finally {
        await mongoose.connection.close();
        process.exit();
    }
};

normalizeStocks();
