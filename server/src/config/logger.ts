import * as path from "path";
import * as fs from "fs";
import winston from "winston";
import morgan from "morgan";

// Setup logging directory
const logsDir = path.join(__dirname, "..", "..", "logs");
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
    console.log("📁 Created logs directory:", logsDir);
}

// Setup Winston logger
export const logger = winston.createLogger({
    level: "info",
    transports: [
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

// Create Morgan stream using Winston
export const morganStream = {
    write: (message: string) => {
        const cleanMessage = message.trim();
        logger.info(`HTTP ${cleanMessage}`);
    },
};

// Get Morgan format based on environment
export function getMorganFormat(nodeEnv: string): string {
    return nodeEnv === "production" ? "combined" : "dev";
}

// Override console methods to use Winston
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