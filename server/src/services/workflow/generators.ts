import { AnalysisContext, WorkflowStep, AnalysisResult } from "@/types";
import {
    analyzeMarket,
    analyzeNews,
    analyzeFundamentals,
    analyzeBull,
    analyzeBear,
    researchManager,
    trader,
    analyzeRisky,
    analyzeSafe,
    analyzeNeutral,
    riskJudge,
} from "@/services/analysis";

// Debate configuration
const MAX_DEBATE_ROUNDS = parseInt(process.env.MAX_DEBATE_ROUNDS || "1", 10);
const MAX_RISK_DEBATE_ROUNDS = parseInt(process.env.MAX_RISK_DEBATE_ROUNDS || "1", 10);

// Helper to generate workflow steps
export function generateWorkflow(marketType: string): WorkflowStep[] {
    const steps: WorkflowStep[] = [];

    // Handler mapping for each analysis type
    const handlers: Record<string, (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>> = {
        market: analyzeMarket,
        news: analyzeNews,
        fundamentals: analyzeFundamentals,
        bull: analyzeBull,
        bear: analyzeBear,
        research_manager: researchManager,
        trader: trader,
        risky: analyzeRisky,
        safe: analyzeSafe,
        neutral: analyzeNeutral,
        risk_judge: riskJudge,
    };

    // Step 1: Market Analysis
    steps.push({
        id: "market",
        label: "Market Analysis",
        description: "Analyzing market data and trends",
        analysisType: "market",
        params: { modelType: "quick" },
        handler: handlers.market,
    });

    // Step 2: News Analysis
    steps.push({
        id: "news",
        label: "News Analysis",
        description: "Analyzing latest news and sentiment",
        analysisType: "news",
        params: { modelType: "quick" },
        handler: handlers.news,
    });

    // Step 3: Fundamentals Analysis
    steps.push({
        id: "fundamentals",
        label: "Fundamentals",
        description: "Analyzing financial statements",
        analysisType: "fundamentals",
        params: { modelType: "quick" },
        handler: handlers.fundamentals,
    });

    // Step 4: Bull/Bear Debate (multiple rounds)
    for (let round = 1; round <= MAX_DEBATE_ROUNDS; round++) {
        steps.push({
            id: `bull_round_${round}`,
            label: `Bull Analysis Round ${round}`,
            description: `Generating bullish arguments (Round ${round})`,
            analysisType: "bull",
            params: { round, modelType: "quick" },
            handler: handlers.bull,
        });
        steps.push({
            id: `bear_round_${round}`,
            label: `Bear Analysis Round ${round}`,
            description: `Generating bearish arguments (Round ${round})`,
            analysisType: "bear",
            params: { round, modelType: "quick" },
            handler: handlers.bear,
        });
    }

    // Step 5: Research Manager
    steps.push({
        id: "research_manager",
        label: "Research Manager",
        description: "Synthesizing research",
        analysisType: "research_manager",
        params: { modelType: "deep" },
        handler: handlers.research_manager,
    });

    // Step 6: Trader Decision
    steps.push({
        id: "trader",
        label: "Trader Decision",
        description: "Making trading decisions",
        analysisType: "trader",
        params: { modelType: "deep" },
        handler: handlers.trader,
    });

    // Step 7: Risk Analysis Debate (multiple rounds)
    for (let round = 1; round <= MAX_RISK_DEBATE_ROUNDS; round++) {
        steps.push({
            id: `risky_round_${round}`,
            label: `Risky Analyst Round ${round}`,
            description: `High risk perspective (Round ${round})`,
            analysisType: "risky",
            params: { round, modelType: "quick" },
            handler: handlers.risky,
        });
        steps.push({
            id: `safe_round_${round}`,
            label: `Safe Analyst Round ${round}`,
            description: `Low risk perspective (Round ${round})`,
            analysisType: "safe",
            params: { round, modelType: "quick" },
            handler: handlers.safe,
        });
        steps.push({
            id: `neutral_round_${round}`,
            label: `Neutral Analyst Round ${round}`,
            description: `Balanced perspective (Round ${round})`,
            analysisType: "neutral",
            params: { round, modelType: "quick" },
            handler: handlers.neutral,
        });
    }

    // Step 8: Risk Judge Final Decision
    steps.push({
        id: "risk_judge",
        label: "Risk Judge",
        description: "Final risk assessment",
        analysisType: "risk_judge",
        params: { modelType: "deep" },
        handler: handlers.risk_judge,
    });

    return steps.map((step) => ({ ...step, status: "idle", updatedAt: undefined, report: undefined as AnalysisResult | undefined })) as WorkflowStep[];
}