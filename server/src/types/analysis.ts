import { AnalysisMetadata } from "@/types";
import { MarketContext } from "@/types";
import { WorkflowStep } from "@/types";

export enum ProposalType {
    BUY = "買入",
    HOLD = "持有",
    SELL = "賣出",
}

export interface AnalysisResult {
    content?: string | null;
    proposal?: ProposalType | null;
    riskLevel?: number | null; // 0-100
    metadata: AnalysisMetadata;
    rawData?: any;
    reportId?: string; // MongoDB _id of the saved report
}

// Forward declare AnalysisContext for WorkflowStep handler
export interface AnalysisContext {
    ticker: string;
    analysisTime: Date;
    market: MarketContext; // Contains all market-related information
    requestId: string;
    tokenTracker: any; // Import from utils
    workflow: WorkflowStep[];
    llm: {
        quick: any; // ChatGoogleGenerativeAI
        deep: any;
    };
}
