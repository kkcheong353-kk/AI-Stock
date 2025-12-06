import express from "express";
import cors from "cors";
import morgan from "morgan";
import * as dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config();

// Import configurations
import { connectDatabase, morganStream, getMorganFormat, getEnvSummary, ENV, validateEnv } from "@/config";
import routes from "@/routes/index";
import { errorHandler, notFoundHandler } from "@/middlewares/errorHandler";
import { cleanupOrphanedRequests } from "@/utils/cleanupOrphanedRequests";

// Initialize and start server
(async () => {
    try {
        // Validate environment variables
        validateEnv();

        // Create Express app instance
        const app = express();

        // Middleware setup
        app.use(cors());
        app.use(express.json());

        // Morgan logging
        const morganFormat = getMorganFormat(ENV.NODE_ENV);
        app.use(morgan(morganFormat, { stream: morganStream }));

        // Serve static files from public directory (production build of client)
        const publicPath = path.join(__dirname, "public");
        app.use(express.static(publicPath));

        // API Routes
        app.use("/api", routes);

        // SPA fallback - serve index.html for all non-API routes
        app.get("*", (req, res) => {
            res.sendFile(path.join(publicPath, "index.html"));
        });

        // 404 Handler (for API routes only, since SPA fallback handles other routes)
        // This is now redundant but kept for explicit API 404s
        app.use("/api/*", notFoundHandler);

        // Error handling (Must be last)
        app.use(errorHandler);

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
        console.log(`   LLM API: ${envSummary.googleApiKey}`);
        console.log(`   Alpha Vantage API: ${envSummary.alphaVantageApiKey}`);
        console.log(`   Alpha Vantage Base URL: ${envSummary.alphaApiBaseUrl}`);
        console.log(`   Virtual Modes: ${envSummary.virtualModes}`);
        console.log(`   Debate Rounds: max=${envSummary.debateRounds.max}, risk=${envSummary.debateRounds.riskMax}`);
        console.log("🔧 LLM will be initialized per request");

        // Start server
        app.listen(ENV.PORT, () => {
            console.log(`🌟 Server running on port ${ENV.PORT}`);
            console.log(`📡 Ready to accept requests at http://localhost:${ENV.PORT}`);
        });
    } catch (error) {
        console.error("❌ Failed to start server:", error);
        process.exit(1);
    }
})();
