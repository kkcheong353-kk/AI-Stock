import express from "express";
import cors from "cors";
import morgan from "morgan";
import * as dotenv from "dotenv";
import mongoose from "mongoose";
import * as path from "path";
import * as fs from "fs";
import winston from "winston";

// Import from new modules
import { MARKET_CONFIGS } from "./config/marketConfigs";
import { createQuickThinkingLLM, createDeepThinkingLLM } from "./config/llmConfigs";
import { analysisController } from "./controllers/analysisController";
import { errorHandler } from "./middlewares/errorHandler";
import { validateAnalyzeRequest } from "./middlewares/validation";

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose
    .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent", {
        // Mongoose 6+ doesn't need these options, but keeping for compatibility
    })
    .then(() => {
        console.log("📊 Connected to MongoDB");
    })
    .catch((error) => {
        console.error("❌ MongoDB connection error:", error);
        process.exit(1);
    });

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

// Setup logging directory and rotating file stream
const logsDir = path.join(__dirname, "..", "logs");
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
    console.log("📁 Created logs directory:", logsDir);
}

// Setup Winston logger for application logs
const logger = winston.createLogger({
    level: "info",
    transports: [
        // Write all logs with importance level of `error` or less to `error.log`
        new winston.transports.File({
            filename: path.join(logsDir, "error.log"),
            level: "error",
            format: winston.format.combine(
                winston.format.timestamp({
                    format: "YYYY-MM-DD HH:mm:ss.SSS",
                }),
                winston.format.errors({ stack: true }),
                winston.format.printf(({ timestamp, level, message, stack }) => {
                    if (stack) {
                        return `${timestamp} ${level}: ${message}\n${stack}`;
                    }
                    return `${timestamp} ${level}: ${message}`;
                })
            ),
        }),
        // Write all logs with importance level of `info` or less to `combined.log`
        new winston.transports.File({
            filename: path.join(logsDir, "app.log"),
            format: winston.format.combine(
                winston.format.timestamp({
                    format: "YYYY-MM-DD HH:mm:ss.SSS",
                }),
                winston.format.errors({ stack: true }),
                winston.format.printf(({ timestamp, level, message, stack }) => {
                    if (stack) {
                        return `${timestamp} ${level}: ${message}\n${stack}`;
                    }
                    return `${timestamp} ${level}: ${message}`;
                })
            ),
        }),
        // Also log to console
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.timestamp({
                    format: "HH:mm:ss.SSS",
                }),
                winston.format.errors({ stack: true }),
                winston.format.printf(({ timestamp, level, message, stack }) => {
                    if (stack) {
                        return `${timestamp} ${level}: ${message}\n${stack}`;
                    }
                    return `${timestamp} ${level}: ${message}`;
                })
            ),
        }),
    ],
});

// Create a stream for Morgan to use Winston
const morganStream = {
    write: (message: string) => {
        // Remove trailing newline from Morgan
        const cleanMessage = message.trim();
        logger.info(`HTTP ${cleanMessage}`);
    },
};

// Override console.log to use Winston
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.log = (...args: any[]) => {
    logger.info(args.join(" "));
};

console.error = (...args: any[]) => {
    logger.error(args.join(" "));
};

console.warn = (...args: any[]) => {
    logger.warn(args.join(" "));
};

const app = express();
app.use(cors());
app.use(express.json());

// Dynamic Morgan format based on environment
const morganFormat = process.env.NODE_ENV === "production" ? "combined" : "dev";
app.use(morgan(morganFormat, { stream: morganStream }));

console.log("=".repeat(50));
console.log("🚀 Server starting...");
console.log("🔧 LLM will be initialized per request");
console.log(
    `🔧 Virtual modes: Market=${VIRTUAL_MODE_MARKET}, News=${VIRTUAL_MODE_NEWS}, Fundamentals=${VIRTUAL_MODE_FUNDAMENTALS}, Bull=${VIRTUAL_MODE_BULL}, Bear=${VIRTUAL_MODE_BEAR}, ResearchManager=${VIRTUAL_MODE_RESEARCH_MANAGER}, Trader=${VIRTUAL_MODE_TRADER}, Risky=${VIRTUAL_MODE_RISKY}, Safe=${VIRTUAL_MODE_SAFE}, Neutral=${VIRTUAL_MODE_NEUTRAL}, RiskJudge=${VIRTUAL_MODE_RISK_JUDGE}`
);

// Routes
app.post("/analyze", validateAnalyzeRequest, analysisController.analyzeRequest);
app.get("/status/:requestId/stream", analysisController.getStatusStream);
app.get("/status/:requestId", analysisController.getStatus);

// Error handling middleware
app.use(errorHandler);

(async () => {
    // Now start the server after logging is setup
    app.listen(3000, () => {
        console.log("🌟 Server running on port 3000");
        console.log("📡 Ready to accept requests at http://localhost:3000");
    });
})();