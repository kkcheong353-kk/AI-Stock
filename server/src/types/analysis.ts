import { AnalysisMetadata } from "@/types/common";
import { MarketConfig } from "@/types/market";
import { WorkflowStep } from "@/types/workflow";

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
    date: string;
    marketConfig: MarketConfig;
    requestId: string;
    tokenTracker: any; // Import from utils
    workflow: WorkflowStep[];
    llm: {
        quick: any; // ChatGoogleGenerativeAI
        deep: any;
    };
}