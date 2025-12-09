// Initialize AppConfig in MongoDB from environment variables
// Run with: npx ts-node -r tsconfig-paths/register scripts/config/init-app-config.ts

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { ENV } from "../../src/config/env";
import { AppConfig, IAppConfig } from "../../src/models/AppConfig";

async function initAppConfig() {
    try {
        console.log("🔌 Connecting to MongoDB...");
        await mongoose.connect(ENV.MONGODB_URI);
        console.log("✅ Connected to MongoDB");

        // Check if config already exists
        const existingConfig = await AppConfig.findOne();
        if (existingConfig) {
            console.log("ℹ️ AppConfig already exists. Skipping initialization.");

            // Optional: Update existing config with new fields if needed?
            // For now, just exit.
            process.exit(0);
        }

        console.log("🚀 Initializing AppConfig from environment variables...");

        // Prepare initial API keys
        const googleKeys = [];
        if (ENV.GOOGLE_GENAI_API_KEY) {
            googleKeys.push({
                key: ENV.GOOGLE_GENAI_API_KEY,
                provider: "google",
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "Imported from .env",
            });
        }

        const alphaKeys = [];
        if (ENV.ALPHA_VANTAGE_API_KEY) {
            alphaKeys.push({
                key: ENV.ALPHA_VANTAGE_API_KEY,
                provider: "alpha_vantage",
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "Imported from .env",
            });
        }

        // Create new config object
        const newConfig: Partial<IAppConfig> = {
            apiKeys: {
                google: googleKeys,
                alphaVantage: alphaKeys,
            },
            virtualModes: {
                market: ENV.VIRTUAL_MODE_MARKET,
                news: ENV.VIRTUAL_MODE_NEWS,
                fundamentals: ENV.VIRTUAL_MODE_FUNDAMENTALS,
                bull: ENV.VIRTUAL_MODE_BULL,
                bear: ENV.VIRTUAL_MODE_BEAR,
                researchManager: ENV.VIRTUAL_MODE_RESEARCH_MANAGER,
                trader: ENV.VIRTUAL_MODE_TRADER,
                risky: ENV.VIRTUAL_MODE_RISKY,
                safe: ENV.VIRTUAL_MODE_SAFE,
                neutral: ENV.VIRTUAL_MODE_NEUTRAL,
                riskJudge: ENV.VIRTUAL_MODE_RISK_JUDGE,
            },
            analysisParams: {
                maxDebateRounds: ENV.MAX_DEBATE_ROUNDS,
                maxRiskDebateRounds: ENV.MAX_RISK_DEBATE_ROUNDS,
                marketDataLookbackMonths: ENV.MARKET_DATA_LOOKBACK_MONTHS,
                companyNewsLookbackDays: ENV.COMPANY_NEWS_LOOKBACK_DAYS,
                globalNewsLookbackDays: ENV.GLOBAL_NEWS_LOOKBACK_DAYS,
                googleNewsMaxPages: ENV.GOOGLE_NEWS_MAX_PAGES,
            },
            dataFormats: {
                stock: ENV.DATA_FORMAT_STOCK as "json" | "csv",
                indicator: ENV.DATA_FORMAT_INDICATOR as "json" | "csv",
                news: "json", // Default
                fundamentals: "json", // Default
            },
            cacheSettings: {
                usePhaseSeparation: ENV.CACHE_USE_PHASE_SEPARATION,
                apiCacheExpiryMs: ENV.API_CACHE_EXPIRY_MS,
            },
            serverSettings: {
                alphaApiBaseUrl: ENV.ALPHA_API_BASE_URL,
            },
        };

        const config = new AppConfig(newConfig);
        await config.save();

        console.log("✅ AppConfig initialized successfully!");
        console.log("ID:", config._id);
    } catch (error) {
        console.error("❌ Error initializing AppConfig:", error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        console.log("👋 Disconnected from MongoDB");
        process.exit(0);
    }
}

initAppConfig();
