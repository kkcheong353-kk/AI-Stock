import { AnalysisResult } from "@/types/analysis";
import { AnalysisContext } from "@/types/analysis";

export interface WorkflowStep {
    id: string;
    label: string;
    description: string;
    analysisType: string;
    params?: {
        modelType?: "quick" | "deep";
        round?: number;
    };
    status?: string;
    updatedAt?: Date;
    report?: AnalysisResult;
    handler: (ctx: AnalysisContext, step: WorkflowStep) => Promise<AnalysisResult>;
}