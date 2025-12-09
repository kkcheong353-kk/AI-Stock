import dayjs from "dayjs";

/**
 * 市場類型顯示輔助函數
 * @deprecated Please use useMarketConfig().getMarketLabel instead
 */
export function getMarketTypeLabel(marketType: string | null): string {
    if (!marketType) return "未指定";
    const labels: Record<string, string> = {
        US: "美股",
        HK: "港股",
        TW: "台股",
    };
    return labels[marketType] || marketType;
}

/**
 * @deprecated Please use useMarketConfig().getMarketSeverity instead
 */
export function getMarketTypeSeverity(marketType: string | null): string {
    if (!marketType) return "secondary";
    const severities: Record<string, string> = {
        US: "success",
        HK: "warning",
        TW: "info",
    };
    return severities[marketType] || "secondary";
}

/**
 * 狀態顯示輔助函數
 */
export function getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
        pending: "等待中",
        processing: "處理中",
        completed: "已完成",
        failed: "失敗",
    };
    return labels[status] || status;
}

export function getStatusSeverity(status: string): string {
    const severities: Record<string, string> = {
        pending: "secondary",
        processing: "info",
        completed: "success",
        failed: "danger",
    };
    return severities[status] || "secondary";
}

/**
 * 分析提案顯示輔助函數
 */
export function getProposalSeverity(proposal: string): string {
    const severities: Record<string, string> = {
        買入: "success",
        持有: "warn",
        賣出: "danger",
    };
    return severities[proposal] || "secondary";
}

/**
 * 風險等級顯示輔助函數
 */
export function getRiskLevelSeverity(riskLevel: number | null): string {
    if (riskLevel === null || riskLevel === undefined) return "info";

    // 根據風險分數返回嚴重程度
    if (riskLevel >= 70) return "danger";
    if (riskLevel >= 40) return "warn";
    return "success";
}

export function formatRiskLevel(riskLevel: number | null): string {
    if (riskLevel === null || riskLevel === undefined) return "-";

    // 直接顯示數字
    return riskLevel.toString();
}

/**
 * 日期格式化輔助函數
 */
export function formatDate(dateString: string | null): string {
    if (!dateString) return "-";
    try {
        return dayjs(dateString).format("YYYY-MM-DD");
    } catch {
        return dateString;
    }
}

export function formatDateTime(dateStr: string | null): string {
    if (!dateStr) return "-";
    try {
        return dayjs(dateStr).format("YYYY-MM-DD HH:mm:ss");
    } catch {
        return dateStr;
    }
}
