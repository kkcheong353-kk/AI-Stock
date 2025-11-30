// Environment variables with defaults and validation
export const ENV = {
    // Node environment
    NODE_ENV: process.env.NODE_ENV || "development",

    // Server configuration
    PORT: parseInt(process.env.PORT || "3000", 10),

    // Database
    MONGODB_URI: process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent",

    // LLM Models
    GOOGLE_GENAI_API_KEY: process.env.GOOGLE_GENAI_API_KEY,

    // Alpha Vantage API
    ALPHA_VANTAGE_API_KEY: process.env.ALPHA_VANTAGE_API_KEY,
    ALPHA_API_BASE_URL: process.env.ALPHA_API_BASE_URL || "https://www.alphavantage.co/query",

    // Virtual Modes (boolean) - default to true unless explicitly set to "false"
    VIRTUAL_MODE_MARKET: process.env.VIRTUAL_MODE_MARKET === "false" ? false : true,
    VIRTUAL_MODE_NEWS: process.env.VIRTUAL_MODE_NEWS === "false" ? false : true,
    VIRTUAL_MODE_FUNDAMENTALS: process.env.VIRTUAL_MODE_FUNDAMENTALS === "false" ? false : true,
    VIRTUAL_MODE_BULL: process.env.VIRTUAL_MODE_BULL === "false" ? false : true,
    VIRTUAL_MODE_BEAR: process.env.VIRTUAL_MODE_BEAR === "false" ? false : true,
    VIRTUAL_MODE_RESEARCH_MANAGER: process.env.VIRTUAL_MODE_RESEARCH_MANAGER === "false" ? false : true,
    VIRTUAL_MODE_TRADER: process.env.VIRTUAL_MODE_TRADER === "false" ? false : true,
    VIRTUAL_MODE_RISKY: process.env.VIRTUAL_MODE_RISKY === "false" ? false : true,
    VIRTUAL_MODE_SAFE: process.env.VIRTUAL_MODE_SAFE === "false" ? false : true,
    VIRTUAL_MODE_NEUTRAL: process.env.VIRTUAL_MODE_NEUTRAL === "false" ? false : true,
    VIRTUAL_MODE_RISK_JUDGE: process.env.VIRTUAL_MODE_RISK_JUDGE === "false" ? false : true,

    // Debate Rounds (number)
    MAX_DEBATE_ROUNDS: parseInt(process.env.MAX_DEBATE_ROUNDS || "1", 10),
    MAX_RISK_DEBATE_ROUNDS: parseInt(process.env.MAX_RISK_DEBATE_ROUNDS || "1", 10),

    // Market Data Lookback (months)
    MARKET_DATA_LOOKBACK_MONTHS: parseInt(process.env.MARKET_DATA_LOOKBACK_MONTHS || "3", 10),

    // News Data Lookback (days)
    COMPANY_NEWS_LOOKBACK_DAYS: parseInt(process.env.COMPANY_NEWS_LOOKBACK_DAYS || "7", 10),
    GLOBAL_NEWS_LOOKBACK_DAYS: parseInt(process.env.GLOBAL_NEWS_LOOKBACK_DAYS || "7", 10),
    GOOGLE_NEWS_MAX_PAGES: parseInt(process.env.GOOGLE_NEWS_MAX_PAGES || "5", 10),

    // Data Formats
    DATA_FORMAT_STOCK: process.env.DATA_FORMAT_STOCK || "csv",
    DATA_FORMAT_INDICATOR: process.env.DATA_FORMAT_INDICATOR || "csv",
    DATA_FORMAT_NEWS: process.env.DATA_FORMAT_NEWS || "json",
    DATA_FORMAT_FUNDAMENTALS: process.env.DATA_FORMAT_FUNDAMENTALS || "json",

    // Cache Configuration
    // If true, cache will use phase (pre-market, market, post-market) as part of file path and MongoDB query
    // If false, cache will only use phaseTimestamp for versioning (current default)
    CACHE_USE_PHASE_SEPARATION: process.env.CACHE_USE_PHASE_SEPARATION === "true" ? true : false,
    // API cache expiry time in milliseconds (default: 5 minutes)
    API_CACHE_EXPIRY_MS: parseInt(process.env.API_CACHE_EXPIRY_MS || "300000", 10),
} as const;

// Type helpers
export type EnvKey = keyof typeof ENV;

// Helper to get dynamic configuration value (Prioritize AppConfig, fallback to ENV)
import { AppConfigService } from "@/services/config/AppConfigService";

export async function getConfigValue<T = any>(key: string): Promise<T> {
    try {
        const config = await AppConfigService.getConfig();

        // Map ENV keys to AppConfig paths
        const mapping: Record<string, any> = {
            MAX_DEBATE_ROUNDS: config.analysisParams.maxDebateRounds,
            MAX_RISK_DEBATE_ROUNDS: config.analysisParams.maxRiskDebateRounds,
            MARKET_DATA_LOOKBACK_MONTHS: config.analysisParams.marketDataLookbackMonths,
            COMPANY_NEWS_LOOKBACK_DAYS: config.analysisParams.companyNewsLookbackDays,
            GLOBAL_NEWS_LOOKBACK_DAYS: config.analysisParams.globalNewsLookbackDays,
            GOOGLE_NEWS_MAX_PAGES: config.analysisParams.googleNewsMaxPages,
            DATA_FORMAT_STOCK: config.dataFormats.stock,
            DATA_FORMAT_INDICATOR: config.dataFormats.indicator,
            DATA_FORMAT_NEWS: config.dataFormats.news,
            DATA_FORMAT_FUNDAMENTALS: config.dataFormats.fundamentals,
            CACHE_USE_PHASE_SEPARATION: config.cacheSettings.usePhaseSeparation,
            API_CACHE_EXPIRY_MS: config.cacheSettings.apiCacheExpiryMs,
            ALPHA_API_BASE_URL: config.serverSettings.alphaApiBaseUrl,
            // Virtual modes
            VIRTUAL_MODE_MARKET: config.virtualModes.market,
            VIRTUAL_MODE_NEWS: config.virtualModes.news,
            VIRTUAL_MODE_FUNDAMENTALS: config.virtualModes.fundamentals,
            VIRTUAL_MODE_BULL: config.virtualModes.bull,
            VIRTUAL_MODE_BEAR: config.virtualModes.bear,
            VIRTUAL_MODE_RESEARCH_MANAGER: config.virtualModes.researchManager,
            VIRTUAL_MODE_TRADER: config.virtualModes.trader,
            VIRTUAL_MODE_RISKY: config.virtualModes.risky,
            VIRTUAL_MODE_SAFE: config.virtualModes.safe,
            VIRTUAL_MODE_NEUTRAL: config.virtualModes.neutral,
            VIRTUAL_MODE_RISK_JUDGE: config.virtualModes.riskJudge,
        };

        if (key in mapping) {
            return mapping[key] as T;
        }

        // Fallback to ENV
        return (ENV as any)[key];
    } catch (error) {
        console.warn(`Failed to get dynamic config for ${key}, falling back to ENV`, error);
        return (ENV as any)[key];
    }
}

// Validation helper
export function validateEnv(): void {
    const requiredVars = ["GOOGLE_GENAI_API_KEY"];
    const missing = requiredVars.filter((key) => !process.env[key]);

    if (missing.length > 0) {
        console.warn(`⚠️  Warning: Missing required environment variables: ${missing.join(", ")}`);
        // throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
    }

    // Check optional Alpha Vantage API key (warning only, not required)
    if (!ENV.ALPHA_VANTAGE_API_KEY) {
        console.warn(`⚠️  Warning: ALPHA_VANTAGE_API_KEY is not set. Alpha Vantage features will not work.`);
    }

    // Validate Alpha Vantage base URL format (basic check)
    try {
        new URL(ENV.ALPHA_API_BASE_URL);
    } catch (e) {
        console.warn(`⚠️  Warning: ALPHA_API_BASE_URL is not a valid URL: "${ENV.ALPHA_API_BASE_URL}"`);
        throw new Error("ALPHA_API_BASE_URL must be a valid URL");
    }

    // Validate port is within valid range
    if (ENV.PORT < 1 || ENV.PORT > 65535) {
        console.warn(`⚠️  Warning: PORT must be between 1 and 65535, got ${ENV.PORT}`);
        throw new Error("PORT must be between 1 and 65535");
    }

    // Validate debate rounds are within reasonable bounds
    if (ENV.MAX_DEBATE_ROUNDS < 1 || ENV.MAX_DEBATE_ROUNDS > 10) {
        console.warn(`⚠️  Warning: MAX_DEBATE_ROUNDS must be between 1 and 10, got ${ENV.MAX_DEBATE_ROUNDS}`);
        throw new Error("MAX_DEBATE_ROUNDS must be between 1 and 10");
    }

    if (ENV.MAX_RISK_DEBATE_ROUNDS < 1 || ENV.MAX_RISK_DEBATE_ROUNDS > 10) {
        console.warn(`⚠️  Warning: MAX_RISK_DEBATE_ROUNDS must be between 1 and 10, got ${ENV.MAX_RISK_DEBATE_ROUNDS}`);
        throw new Error("MAX_RISK_DEBATE_ROUNDS must be between 1 and 10");
    }

    // Validate market data lookback months
    if (ENV.MARKET_DATA_LOOKBACK_MONTHS < 1 || ENV.MARKET_DATA_LOOKBACK_MONTHS > 24) {
        console.warn(`⚠️  Warning: MARKET_DATA_LOOKBACK_MONTHS must be between 1 and 24, got ${ENV.MARKET_DATA_LOOKBACK_MONTHS}`);
        throw new Error("MARKET_DATA_LOOKBACK_MONTHS must be between 1 and 24");
    }

    // Validate news lookback days
    if (ENV.COMPANY_NEWS_LOOKBACK_DAYS < 1 || ENV.COMPANY_NEWS_LOOKBACK_DAYS > 30) {
        console.warn(`⚠️  Warning: COMPANY_NEWS_LOOKBACK_DAYS must be between 1 and 30, got ${ENV.COMPANY_NEWS_LOOKBACK_DAYS}`);
        throw new Error("COMPANY_NEWS_LOOKBACK_DAYS must be between 1 and 30");
    }

    if (ENV.GLOBAL_NEWS_LOOKBACK_DAYS < 1 || ENV.GLOBAL_NEWS_LOOKBACK_DAYS > 30) {
        console.warn(`⚠️  Warning: GLOBAL_NEWS_LOOKBACK_DAYS must be between 1 and 30, got ${ENV.GLOBAL_NEWS_LOOKBACK_DAYS}`);
        throw new Error("GLOBAL_NEWS_LOOKBACK_DAYS must be between 1 and 30");
    }

    if (ENV.GOOGLE_NEWS_MAX_PAGES < 1 || ENV.GOOGLE_NEWS_MAX_PAGES > 10) {
        console.warn(`⚠️  Warning: GOOGLE_NEWS_MAX_PAGES must be between 1 and 10, got ${ENV.GOOGLE_NEWS_MAX_PAGES}`);
        throw new Error("GOOGLE_NEWS_MAX_PAGES must be between 1 and 10");
    }

    // Validate data formats
    const validFormats = ["json", "csv"];
    const dataFormatKeys = ["DATA_FORMAT_STOCK", "DATA_FORMAT_INDICATOR", "DATA_FORMAT_NEWS", "DATA_FORMAT_FUNDAMENTALS"] as const;

    for (const key of dataFormatKeys) {
        const value = ENV[key];
        if (!validFormats.includes(value)) {
            console.warn(`⚠️  Warning: ${key} must be one of: ${validFormats.join(", ")}, got "${value}"`);
            throw new Error(`${key} must be one of: ${validFormats.join(", ")}`);
        }
    }

    // Validate MongoDB URI format (basic check)
    if (!ENV.MONGODB_URI.startsWith("mongodb://") && !ENV.MONGODB_URI.startsWith("mongodb+srv://")) {
        console.warn(`⚠️  Warning: MONGODB_URI must start with mongodb:// or mongodb+srv://, got "${ENV.MONGODB_URI}"`);
        throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://");
    }
}

// Helper to get environment summary
export function getEnvSummary(): Record<string, any> {
    return {
        nodeEnv: ENV.NODE_ENV,
        port: ENV.PORT,
        mongoUri: ENV.MONGODB_URI ? "[SET]" : "[NOT SET]",
        googleApiKey: ENV.GOOGLE_GENAI_API_KEY ? "[SET]" : "[NOT SET]",
        alphaVantageApiKey: ENV.ALPHA_VANTAGE_API_KEY ? "[SET]" : "[NOT SET]",
        alphaApiBaseUrl: ENV.ALPHA_API_BASE_URL,
        llmModels: {
            apiKeyConfigured: !!ENV.GOOGLE_GENAI_API_KEY,
        },
        virtualModes:
            Object.entries(ENV)
                .filter(([key]) => key.startsWith("VIRTUAL_MODE_"))
                .filter(([_, value]) => value === true)
                .map(([key]) => key.replace("VIRTUAL_MODE_", "").toLowerCase())
                .join(", ") || "none",
        debateRounds: {
            max: ENV.MAX_DEBATE_ROUNDS,
            riskMax: ENV.MAX_RISK_DEBATE_ROUNDS,
        },
        dataFormats: {
            stock: ENV.DATA_FORMAT_STOCK,
            indicator: ENV.DATA_FORMAT_INDICATOR,
            news: ENV.DATA_FORMAT_NEWS,
            fundamentals: ENV.DATA_FORMAT_FUNDAMENTALS,
        },
    };
}
