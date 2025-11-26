export function getStepColorClass(analysisType: string): string {
    const colorMap: Record<string, string> = {
        market: "bg-blue-50 border-blue-400",
        news: "bg-green-50 border-green-400",
        fundamentals: "bg-purple-50 border-purple-400",
        bull: "bg-green-50 border-green-400",
        bear: "bg-red-50 border-red-400",
        trader: "bg-indigo-50 border-indigo-400",
        research_manager: "bg-cyan-50 border-cyan-400",
        risky: "bg-orange-50 border-orange-400",
        safe: "bg-teal-50 border-teal-400",
        neutral: "bg-gray-50 border-gray-400",
        risk_judge: "bg-red-50 border-red-400",
    };
    return colorMap[analysisType] || "bg-gray-50 border-gray-400";
}
