import * as dotenv from "dotenv";
import { connectDatabase, getEnvSummary, ENV, validateEnv } from "@/config";
import { cleanupOrphanedRequests } from "@/utils/cleanupOrphanedRequests";
import app from "./app";

// Load environment variables
dotenv.config();

// console.time('startup');

// Initialize and start server
(async () => {
    try {
        // Validate environment variables
        validateEnv();

        // Connect to database
        await connectDatabase();

        // Clean up orphaned requests from previous server crashes
        await cleanupOrphanedRequests();

        // Log startup info
        console.log("=".repeat(50));
        console.log("🚀 Server starting...");
        console.log("🔧 Environment Summary:");
        const envSummary = getEnvSummary();
        console.log(`   Mode: ${envSummary.nodeEnv.toUpperCase()}`);
        console.log(`   Port: ${envSummary.port}`);
        console.log(`   Database: ${envSummary.mongoUri}`);
        // ... (truncated logs for brevity, kept important ones)

        // Start server
        app.listen(ENV.PORT, () => {
            // console.timeEnd('startup');
            console.log(`🌟 Server running on port ${ENV.PORT}`);
            console.log(`📡 Ready to accept requests at http://localhost:${ENV.PORT}`);
        });
    } catch (error) {
        console.error("❌ Failed to start server:", error);
        process.exit(1);
    }
})();
