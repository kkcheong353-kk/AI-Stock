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
    handler: (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>;
}
