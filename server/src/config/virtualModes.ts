// Virtual mode configurations for each analysis function
export const VIRTUAL_MODES = {
    MARKET: process.env.VIRTUAL_MODE_MARKET === "true",
    NEWS: process.env.VIRTUAL_MODE_NEWS === "true",
    FUNDAMENTALS: process.env.VIRTUAL_MODE_FUNDAMENTALS === "true",
    BULL: process.env.VIRTUAL_MODE_BULL === "true",
    BEAR: process.env.VIRTUAL_MODE_BEAR === "true",
    RESEARCH_MANAGER: process.env.VIRTUAL_MODE_RESEARCH_MANAGER === "true",
    TRADER: process.env.VIRTUAL_MODE_TRADER === "true",
    RISKY: process.env.VIRTUAL_MODE_RISKY === "true",
    SAFE: process.env.VIRTUAL_MODE_SAFE === "true",
    NEUTRAL: process.env.VIRTUAL_MODE_NEUTRAL === "true",
    RISK_JUDGE: process.env.VIRTUAL_MODE_RISK_JUDGE === "true",
} as const;

// Debate configuration
export const DEBATE_CONFIG = {
    MAX_DEBATE_ROUNDS: parseInt(process.env.MAX_DEBATE_ROUNDS || "1", 10),
    MAX_RISK_DEBATE_ROUNDS: parseInt(process.env.MAX_RISK_DEBATE_ROUNDS || "1", 10),
} as const;

// Helper function to get virtual mode status
export function isVirtualMode(analysisType: keyof typeof VIRTUAL_MODES): boolean {
    return VIRTUAL_MODES[analysisType];
}

// Helper function to log all virtual modes
export function getVirtualModesSummary(): string {
    const activeModes = Object.entries(VIRTUAL_MODES)
        .filter(([_, enabled]) => enabled)
        .map(([key, _]) => key.toLowerCase().replace('_', ''))
        .join(", ");

    return activeModes || "none";
}