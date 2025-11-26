import { AnalysisMetadata } from "@/types";
import { MarketConfig, MarketContext } from "@/types";
import { WorkflowStep } from "@/types";

export enum ProposalType {
    BUY = "買入",
    HOLD = "持有",
    SELL = "賣出",
}

export interface AnalysisResult {
    content: string;
    proposal?: ProposalType | null;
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
