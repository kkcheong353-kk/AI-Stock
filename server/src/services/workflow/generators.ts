import { AnalysisContext, WorkflowStep, AnalysisResult } from "@/types";
import { analyzeMarket, analyzeNews, analyzeFundamentals, analyzeBull, analyzeBear, researchManager, trader, analyzeRisky, analyzeSafe, analyzeNeutral, riskJudge } from "@/services/analysis";
import { getConfigValue } from "@/config";

// Helper to generate workflow steps
export async function generateWorkflow(marketType: string): Promise<WorkflowStep[]> {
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
        params: { llmModel: "quick" },
        handler: handlers.market,
    });

    // Step 2: News Analysis
    steps.push({
        id: "news",
        label: "News Analysis",
        description: "Analyzing latest news and sentiment",
        analysisType: "news",
        params: { llmModel: "quick" },
        handler: handlers.news,
    });

    // Step 3: Fundamentals Analysis
    steps.push({
        id: "fundamentals",
        label: "Fundamentals",
        description: "Analyzing financial statements",
        analysisType: "fundamentals",
        params: { llmModel: "quick" },
        handler: handlers.fundamentals,
    });

    // Step 4: Bull/Bear Debate (multiple rounds)
    const maxDebateRounds = await getConfigValue<number>("MAX_DEBATE_ROUNDS");
    for (let round = 1; round <= maxDebateRounds; round++) {
        steps.push({
            id: `bull_round_${round}`,
            label: `Bull Analysis Round ${round}`,
            description: `Generating bullish arguments (Round ${round})`,
            analysisType: "bull",
            params: { round, llmModel: "quick" },
            handler: handlers.bull,
        });
        steps.push({
            id: `bear_round_${round}`,
            label: `Bear Analysis Round ${round}`,
            description: `Generating bearish arguments (Round ${round})`,
            analysisType: "bear",
            params: { round, llmModel: "quick" },
            handler: handlers.bear,
        });
    }

    // Step 5: Research Manager
    steps.push({
        id: "research_manager",
        label: "Research Manager",
        description: "Synthesizing research",
        analysisType: "research_manager",
        params: { llmModel: "deep" },
        handler: handlers.research_manager,
    });

    // Step 6: Trader Decision
    steps.push({
        id: "trader",
        label: "Trader Decision",
        description: "Making trading decisions",
        analysisType: "trader",
        params: { llmModel: "deep" },
        handler: handlers.trader,
    });

    // Step 7: Risk Analysis Debate (multiple rounds)
    const maxRiskDebateRounds = await getConfigValue<number>("MAX_RISK_DEBATE_ROUNDS");
    for (let round = 1; round <= maxRiskDebateRounds; round++) {
        steps.push({
            id: `risky_round_${round}`,
            label: `Risky Analyst Round ${round}`,
            description: `High risk perspective (Round ${round})`,
            analysisType: "risky",
            params: { round, llmModel: "quick" },
            handler: handlers.risky,
        });
        steps.push({
            id: `safe_round_${round}`,
            label: `Safe Analyst Round ${round}`,
            description: `Low risk perspective (Round ${round})`,
            analysisType: "safe",
            params: { round, llmModel: "quick" },
            handler: handlers.safe,
        });
        steps.push({
            id: `neutral_round_${round}`,
            label: `Neutral Analyst Round ${round}`,
            description: `Balanced perspective (Round ${round})`,
            analysisType: "neutral",
            params: { round, llmModel: "quick" },
            handler: handlers.neutral,
        });
    }

    // Step 8: Risk Judge Final Decision
    steps.push({
        id: "risk_judge",
        label: "Risk Judge",
        description: "Final risk assessment",
        analysisType: "risk_judge",
        params: { llmModel: "deep" },
        handler: handlers.risk_judge,
    });

    return steps.map((step) => ({ ...step, status: "idle", updatedAt: undefined, report: undefined as AnalysisResult | undefined })) as WorkflowStep[];
}
