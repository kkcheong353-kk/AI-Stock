// Verify dynamic configuration system and caching
// Run with: npx ts-node -r tsconfig-paths/register scripts/config/verify-config.ts

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { ENV, getConfigValue } from "../../src/config";
import { AppConfigService } from "../../src/services/config/AppConfigService";

async function verifyConfig() {
    try {
        console.log("🔌 Connecting to MongoDB...");
        await mongoose.connect(ENV.MONGODB_URI);
        console.log("✅ Connected to MongoDB");

        console.log("\n--- Initial Check ---");
        const initialMode = await getConfigValue("VIRTUAL_MODE_MARKET");
        console.log("Current VIRTUAL_MODE_MARKET:", initialMode);

        const initialMaxPages = await getConfigValue("GOOGLE_NEWS_MAX_PAGES");
        console.log("Current GOOGLE_NEWS_MAX_PAGES:", initialMaxPages);

        console.log("\n--- Update Check ---");
        // Toggle Virtual Mode
        const config = await AppConfigService.getConfig();
        const newMode = !config.virtualModes.market;
        console.log(`Updating VIRTUAL_MODE_MARKET to ${newMode}...`);

        await AppConfigService.updateConfig({ virtualModes: { ...config.virtualModes, market: newMode } });

        const updatedMode = await getConfigValue("VIRTUAL_MODE_MARKET");
        console.log("Updated VIRTUAL_MODE_MARKET:", updatedMode);

        if (updatedMode === newMode) {
            console.log("✅ Verification SUCCESS: Value updated correctly.");
        } else {
            console.error("❌ Verification FAILED: Value did not update.");
        }

        // Revert change via Service (should invalidate cache)
        console.log("\n--- Reverting Change via Service ---");
        await AppConfigService.updateConfig({ virtualModes: { ...config.virtualModes, market: !newMode } });
        const revertedMode = await getConfigValue("VIRTUAL_MODE_MARKET");
        console.log("Reverted VIRTUAL_MODE_MARKET:", revertedMode);

        // Test Cache
        console.log("\n--- Cache Verification ---");
        // 1. Current value is cached now.
        // 2. Update DB directly (bypass service)
        console.log("Updating DB directly (bypassing service)...");
        const AppConfigModel = mongoose.model("AppConfig");
        await AppConfigModel.updateOne({}, { $set: { "virtualModes.market": newMode } });

        // 3. Get value (should be OLD value due to cache)
        const cachedMode = await getConfigValue("VIRTUAL_MODE_MARKET");
        console.log("Value from Cache (should be old):", cachedMode);

        if (cachedMode === revertedMode) {
            console.log("✅ Cache Verification SUCCESS: Served cached value.");
        } else {
            console.log("❌ Cache Verification FAILED: Did not serve cached value.");
        }

        // 4. Invalidate cache manually (or wait, but we can't wait here easily)
        // We will just revert the DB change directly to clean up
        await AppConfigModel.updateOne({}, { $set: { "virtualModes.market": !newMode } });
    } catch (error) {
        console.error("❌ Verification Error:", error);
        if (error instanceof Error) {
            console.error(error.stack);
        }
    } finally {
        await mongoose.disconnect();
        console.log("👋 Disconnected from MongoDB");
        process.exit(0);
    }
}

verifyConfig();
