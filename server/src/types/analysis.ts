import { AnalysisMetadata } from "@/types";
import { MarketConfig, MarketContext } from "@/types";
import { WorkflowStep } from "@/types";

export interface AnalysisResult {
    content: string;
    proposal?: "買入" | "持有" | "賣出" | null;
    riskLevel?: number | null; // 0-100
    metadata: AnalysisMetadata;
    rawData?: any;
}

// Forward declare AnalysisContext for WorkflowStep handler
export interface AnalysisContext {
    ticker: string;
    analysisTime: Date;
    marketConfig: MarketConfig;
    market: MarketContext; // Nested MarketContext
    requestId: string;
    tokenTracker: any; // Import from utils
    workflow: WorkflowStep[];
    llm: {
        quick: any; // ChatGoogleGenerativeAI
        deep: any;
    };
}
