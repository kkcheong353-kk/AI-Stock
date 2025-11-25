import express from "express";
import cors from "cors";
import morgan from "morgan";
import * as dotenv from "dotenv";

// Import configurations
import { connectDatabase, morganStream, getVirtualModesSummary } from "@/config";
import routes from "@/routes/index";
import { errorHandler } from "@/middlewares/errorHandler";

// Load environment variables
dotenv.config();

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
        `🔧 Virtual modes: ${getVirtualModesSummary()}`
    );

    // Start server
    app.listen(3000, () => {
        console.log("🌟 Server running on port 3000");
        console.log("📡 Ready to accept requests at http://localhost:3000");
    });
})();