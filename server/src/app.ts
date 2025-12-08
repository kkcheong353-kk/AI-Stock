import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { morganStream, getMorganFormat, ENV } from "@/config";
import routes from "@/routes/index";
import { errorHandler, notFoundHandler } from "@/middlewares/errorHandler";

// Create Express app instance
const app = express();

// Middleware setup
app.use(cors());
app.use(express.json());

// Morgan logging
const morganFormat = getMorganFormat(ENV.NODE_ENV);
app.use(morgan(morganFormat, { stream: morganStream }));

// Serve static files from public directory (production build of client)
const publicPath = path.join(__dirname, "../public"); // Check path relative to src/app.ts vs src/server.ts
app.use(express.static(publicPath));

// API Routes
app.use("/api", routes);

// SPA fallback - serve index.html for all non-API routes
app.get("*", (req, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
});

// 404 Handler
app.use("/api/*", notFoundHandler);

// Error handling (Must be last)
app.use(errorHandler);

export default app;
