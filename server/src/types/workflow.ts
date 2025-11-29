import { AnalysisResult, AnalysisContext } from "@/types";

export interface WorkflowStep {
    id: string;
    label: string;
    description: string;
    analysisType: string;
    params?: {
        llmModel?: "quick" | "deep";
        round?: number;
    };
    status?: string;
    updatedAt?: Date;
    report?: AnalysisResult;
    // proposal?: "買入" | "持有" | "賣出";
    // riskLevel?: number;
    // reportId?: string;
    handler: (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>;
}
