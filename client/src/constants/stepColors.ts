export function getStepColorClass(analysisType: string): string {
    const colorMap: Record<string, string> = {
        market: "bg-blue-50 dark:bg-blue-900/20 border-blue-400 dark:border-blue-600",
        news: "bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600",
        fundamentals: "bg-purple-50 dark:bg-purple-900/20 border-purple-400 dark:border-purple-600",
        bull: "bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600",
        bear: "bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600",
        trader: "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-400 dark:border-indigo-600",
        research_manager: "bg-cyan-50 dark:bg-cyan-900/20 border-cyan-400 dark:border-cyan-600",
        risky: "bg-orange-50 dark:bg-orange-900/20 border-orange-400 dark:border-orange-600",
        safe: "bg-teal-50 dark:bg-teal-900/20 border-teal-400 dark:border-teal-600",
        neutral: "bg-gray-50 dark:bg-gray-900/20 border-gray-400 dark:border-gray-600",
        risk_judge: "bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600",
    };
    return colorMap[analysisType] || "bg-gray-50 dark:bg-gray-900/20 border-gray-400 dark:border-gray-600";
}
