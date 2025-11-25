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

    // Data Formats
    DATA_FORMAT_STOCK: process.env.DATA_FORMAT_STOCK || "json",
    DATA_FORMAT_INDICATOR: process.env.DATA_FORMAT_INDICATOR || "json",
    DATA_FORMAT_NEWS: process.env.DATA_FORMAT_NEWS || "json",
    DATA_FORMAT_FUNDAMENTALS: process.env.DATA_FORMAT_FUNDAMENTALS || "json",
} as const;

// Type helpers
export type EnvKey = keyof typeof ENV;

// Validation helper
export function validateEnv(): void {
    const requiredVars = ['GOOGLE_GENAI_API_KEY'];
    const missing = requiredVars.filter(key => !process.env[key]);

    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    // Validate port is within valid range
    if (ENV.PORT < 1 || ENV.PORT > 65535) {
        throw new Error('PORT must be between 1 and 65535');
    }

    // Validate debate rounds are within reasonable bounds
    if (ENV.MAX_DEBATE_ROUNDS < 1 || ENV.MAX_DEBATE_ROUNDS > 10) {
        throw new Error('MAX_DEBATE_ROUNDS must be between 1 and 10');
    }

    if (ENV.MAX_RISK_DEBATE_ROUNDS < 1 || ENV.MAX_RISK_DEBATE_ROUNDS > 10) {
        throw new Error('MAX_RISK_DEBATE_ROUNDS must be between 1 and 10');
    }

    // Validate data formats
    const validFormats = ['json', 'csv'];
    const dataFormatKeys = ['DATA_FORMAT_STOCK', 'DATA_FORMAT_INDICATOR', 'DATA_FORMAT_NEWS', 'DATA_FORMAT_FUNDAMENTALS'] as const;

    for (const key of dataFormatKeys) {
        const value = ENV[key];
        if (!validFormats.includes(value)) {
            throw new Error(`${key} must be one of: ${validFormats.join(', ')}`);
        }
    }

    // Validate MongoDB URI format (basic check)
    if (!ENV.MONGODB_URI.startsWith('mongodb://') && !ENV.MONGODB_URI.startsWith('mongodb+srv://')) {
        throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://');
    }
}

// Helper to get environment summary
export function getEnvSummary(): Record<string, any> {
    return {
        nodeEnv: ENV.NODE_ENV,
        port: ENV.PORT,
        mongoUri: ENV.MONGODB_URI ? "[SET]" : "[NOT SET]",
        googleApiKey: ENV.GOOGLE_GENAI_API_KEY ? "[SET]" : "[NOT SET]",
        llmModels: {
            apiKeyConfigured: !!ENV.GOOGLE_GENAI_API_KEY,
        },
        virtualModes: Object.entries(ENV)
            .filter(([key]) => key.startsWith('VIRTUAL_MODE_'))
            .filter(([_, value]) => value === true)
            .map(([key]) => key.replace('VIRTUAL_MODE_', '').toLowerCase())
            .join(', ') || 'none',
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