import express from "express";
import cors from "cors";
import morgan from "morgan";
import * as dotenv from "dotenv";

// Import configurations
import { connectDatabase } from "@/config/database";
import { morganStream } from "@/config/logger";
import routes from "@/routes/index";
import { errorHandler } from "@/middlewares/errorHandler";

// Load environment variables
dotenv.config();

// Global configuration - individual virtual modes for each function
const VIRTUAL_MODE_MARKET = process.env.VIRTUAL_MODE_MARKET === "true" || false;
const VIRTUAL_MODE_NEWS = process.env.VIRTUAL_MODE_NEWS === "true" || false;
const VIRTUAL_MODE_FUNDAMENTALS = process.env.VIRTUAL_MODE_FUNDAMENTALS === "true" || false;
const VIRTUAL_MODE_BULL = process.env.VIRTUAL_MODE_BULL === "true" || false;
const VIRTUAL_MODE_BEAR = process.env.VIRTUAL_MODE_BEAR === "true" || false;
const VIRTUAL_MODE_RESEARCH_MANAGER = process.env.VIRTUAL_MODE_RESEARCH_MANAGER === "true" || false;
const VIRTUAL_MODE_TRADER = process.env.VIRTUAL_MODE_TRADER === "true" || false;
const VIRTUAL_MODE_RISKY = process.env.VIRTUAL_MODE_RISKY === "true" || false;
const VIRTUAL_MODE_SAFE = process.env.VIRTUAL_MODE_SAFE === "true" || false;
const VIRTUAL_MODE_NEUTRAL = process.env.VIRTUAL_MODE_NEUTRAL === "true" || false;
const VIRTUAL_MODE_RISK_JUDGE = process.env.VIRTUAL_MODE_RISK_JUDGE === "true" || false;

// Debate configuration
const MAX_DEBATE_ROUNDS = parseInt(process.env.MAX_DEBATE_ROUNDS || "1", 10);
const MAX_RISK_DEBATE_ROUNDS = parseInt(process.env.MAX_RISK_DEBATE_ROUNDS || "1", 10);

const app = express();

// Middleware setup
app.use(cors());
app.use(express.json());

// Morgan logging
const morganFormat = process.env.NODE_ENV === "production" ? "combined" : "dev";
app.use(morgan(morganFormat, { stream: morganStream }));

// Routes
app.use(routes);

// Error handling
app.use(errorHandler);

// Initialize and start server
(async () => {
    // Connect to database
    await connectDatabase();

    // Log startup info
    console.log("=".repeat(50));
    console.log("🚀 Server starting...");
    console.log("🔧 LLM will be initialized per request");
    console.log(
        `🔧 Virtual modes: Market=${VIRTUAL_MODE_MARKET}, News=${VIRTUAL_MODE_NEWS}, Fundamentals=${VIRTUAL_MODE_FUNDAMENTALS}, Bull=${VIRTUAL_MODE_BULL}, Bear=${VIRTUAL_MODE_BEAR}, ResearchManager=${VIRTUAL_MODE_RESEARCH_MANAGER}, Trader=${VIRTUAL_MODE_TRADER}, Risky=${VIRTUAL_MODE_RISKY}, Safe=${VIRTUAL_MODE_SAFE}, Neutral=${VIRTUAL_MODE_NEUTRAL}, RiskJudge=${VIRTUAL_MODE_RISK_JUDGE}`
    );

    // Start server
    app.listen(3000, () => {
        console.log("🌟 Server running on port 3000");
        console.log("📡 Ready to accept requests at http://localhost:3000");
    });
})();