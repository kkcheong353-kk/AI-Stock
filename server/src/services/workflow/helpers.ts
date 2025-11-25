// Helper functions for workflow operations

// Helper function to get report from workflow by analysisType
export function getReportFromWorkflow(workflow: any[], analysisType: string, round?: number): any {
    const step = workflow.find((s) => {
        if (s.analysisType !== analysisType) return false;
        if (round !== undefined && s.params?.round !== round) return false;
        return true;
    });
    return step?.report;
}

// Helper function to construct debate history from workflow
export function getDebateHistory(workflow: any[], types: string[]): string {
    const history: string[] = [];
    const completedSteps = workflow.filter((s) => types.includes(s.analysisType) && s.status === "completed" && s.report);
    for (const step of completedSteps) {
        const roundStr = step.params?.round ? `Round ${step.params.round}` : "";
        const speaker = step.analysisType.charAt(0).toUpperCase() + step.analysisType.slice(1);
        history.push(`${roundStr ? roundStr + " - " : ""}${speaker}: ${step.report.content}`);
    }
    return history.length > 0 ? history.join("\n\n") : "無辯論歷史";
}

// Helper function to get the latest report content for a specific type
export function getLatestReportContent(workflow: any[], type: string): string {
    const steps = workflow.filter((s) => s.analysisType === type && s.status === "completed" && s.report);
    if (steps.length === 0) return "無";
    const lastStep = steps[steps.length - 1];
    return lastStep.report.content;
}