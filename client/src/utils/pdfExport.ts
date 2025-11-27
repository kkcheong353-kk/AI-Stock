import html2pdf from "html2pdf.js";
import html2canvas from "html2canvas";
import { marked } from "marked";
import dayjs from "dayjs";
import { formatDuration, formatNumber } from "./formatters";
import { normalizeMarkdown } from "./markdown";
import type { WorkflowStep, GlobalInfo } from "@/types";

// Helper to get colors for PDF based on analysis type
function getStepStyle(analysisType: string) {
    switch (analysisType) {
        case "market":
            return { color: "#2563eb", bg: "#eff6ff", border: "#3b82f6" }; // blue
        case "news":
        case "bull":
            return { color: "#059669", bg: "#f0fdf4", border: "#10b981" }; // green
        case "bear":
        case "risk_judge":
            return { color: "#dc2626", bg: "#fef2f2", border: "#ef4444" }; // red
        case "fundamentals":
            return { color: "#7c3aed", bg: "#faf5ff", border: "#8b5cf6" }; // purple
        case "risky":
            return { color: "#ea580c", bg: "#fff7ed", border: "#f97316" }; // orange
        case "safe":
            return { color: "#0d9488", bg: "#f0fdfa", border: "#14b8a6" }; // teal
        case "neutral":
            return { color: "#4b5563", bg: "#f9fafb", border: "#9ca3af" }; // gray
        case "trader":
            return { color: "#4f46e5", bg: "#eef2ff", border: "#6366f1" }; // indigo
        case "research_manager":
            return { color: "#0891b2", bg: "#ecfeff", border: "#06b6d4" }; // cyan
        default:
            return { color: "#4b5563", bg: "#f3f4f6", border: "#9ca3af" }; // gray
    }
}

export async function exportToPDF(ticker: string, date: Date, workflow: WorkflowStep[], globalInfo: GlobalInfo, chartElement: HTMLElement | null) {
    // Filter completed steps with reports
    const completedSteps = workflow.filter((step) => step.status === "completed" && step.report);

    if (completedSteps.length === 0) {
        throw new Error("沒有可導出的報告");
    }

    // Helper: Create paginated content
    const createPaginatedContent = (content: string, className: string = "") => {
        const normalizedContent = normalizeMarkdown(content);
        const html = marked.parse(normalizedContent) as string;

        const parser = new DOMParser();
        const doc = parser.parseFromString(`<div>${html}</div>`, "text/html");
        const container = doc.body.firstChild as HTMLElement;

        let result = "";

        const processNode = (node: Node): string => {
            if (node.nodeType === Node.TEXT_NODE) {
                return node.textContent || "";
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                const tagName = element.tagName.toLowerCase();

                const blockElements = ["p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "blockquote", "pre"];

                if (blockElements.includes(tagName)) {
                    let innerHTML = "";
                    element.childNodes.forEach((child) => {
                        innerHTML += processNode(child);
                    });

                    const wrappedHTML = `<${tagName}${Array.from(element.attributes)
                        .map((attr) => ` ${attr.name}="${attr.value}"`)
                        .join("")}>${innerHTML}</${tagName}>`;
                    result += `<div style="page-break-inside: avoid; margin-bottom: 0.5rem; ${className}">${wrappedHTML}</div>`;
                    return "";
                } else {
                    let htmlString = `<${tagName}`;
                    Array.from(element.attributes).forEach((attr) => {
                        htmlString += ` ${attr.name}="${attr.value}"`;
                    });
                    htmlString += ">";

                    element.childNodes.forEach((child) => {
                        htmlString += processNode(child);
                    });

                    htmlString += `</${tagName}>`;
                    return htmlString;
                }
            }
            return "";
        };

        if (container) {
            container.childNodes.forEach(processNode);
        }
        return result;
    };

    // Capture chart image
    let chartImage = "";
    if (chartElement) {
        try {
            console.log("📊 [PDF] Exporting chart image...");
            const canvasElement = chartElement.querySelector(".apexcharts-canvas");
            if (canvasElement) {
                const canvas = await html2canvas(canvasElement as HTMLElement, {
                    scale: 2,
                    useCORS: true,
                    allowTaint: false,
                });
                chartImage = canvas.toDataURL("image/png");
                console.log("📊 [PDF] Chart image exported successfully");
            } else {
                console.warn("📊 [PDF] Chart canvas not found");
            }
        } catch (error) {
            console.error("❌ [PDF] Failed to export chart image:", error);
        }
    }

    // Generate TOC dynamically
    let toc = '<div style="margin: 20px 0; page-break-inside: avoid;"><h2 style="color: #2563eb; margin-bottom: 10px;">目錄</h2><ul style="list-style: none; padding: 0;">';
    completedSteps.forEach((step) => {
        const style = getStepStyle(step.analysisType);
        toc += `<li style="margin: 5px 0;"><a href="#step-${step.id}" style="color: ${style.color}; text-decoration: none;">${step.label}</a></li>`;
    });
    toc += "</ul></div>";

    const dateForPDF = new Date(date);
    dateForPDF.setHours(0, 0, 0, 0);
    const dateString = dateForPDF.toISOString().split("T")[0];

    // Generate Report Content Dynamically
    const reportContent = completedSteps
        .map((step) => {
            const style = getStepStyle(step.analysisType);
            const metadata = step.report?.metadata;
            const metadataHtml = metadata
                ? `
            <div style="background: ${style.bg}; border-left: 4px solid ${style.border}; padding: 10px; margin: 10px 0; font-size: 12px;">
                處理時間: ${formatDuration(metadata.duration)} | 
                Token: ${formatNumber(metadata.tokenUsage.totalTokens)} | 
                平均對數概率: ${metadata.avgLogprobs || "N/A"}
            </div>`
                : "";

            return `
            <div id="step-${step.id}" style="margin: 30px 0; page-break-inside: avoid;">
                <h2 style="color: ${style.color}; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; margin-bottom: 10px;">${step.label}</h2>
                ${metadataHtml}
                <div style="line-height: 1.6; margin-top: 10px;">${createPaginatedContent(step.report?.content || "")}</div>
            </div>
        `;
        })
        .join("");

    const element = document.createElement("div");
    element.innerHTML = `
    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; font-size: 14px;">
      <h1 style="text-align: center; color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px; page-break-after: avoid;">
        ${ticker} 股票分析報告 - ${dayjs(dateForPDF).format("YYYY/MM/DD")}
      </h1>
      
      ${toc}
      
      ${
          globalInfo.totalDuration && globalInfo.totalTokenUsage
              ? `
      <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 15px; margin: 20px 0; page-break-inside: avoid;">
        <h2 style="color: #0ea5e9; margin-top: 0;">分析總結</h2>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px;">
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #059669;">${formatDuration(globalInfo.totalDuration)}</div>
            <div style="font-size: 12px; color: #6b7280;">總處理時間</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #2563eb;">${formatNumber(globalInfo.totalTokenUsage.inputTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">輸入 Token</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #ea580c;">${formatNumber(globalInfo.totalTokenUsage.outputTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">輸出 Token</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #7c3aed;">${formatNumber(globalInfo.totalTokenUsage.totalTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">總 Token</div>
          </div>
        </div>
      </div>
      `
              : ""
      }

      ${
          chartImage
              ? `
      <div style="margin: 30px 0; page-break-inside: avoid;">
        <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">股票價格圖表</h2>
        <img src="${chartImage}" style="width: 100%; max-width: 600px; height: auto; border: 1px solid #e5e7eb; border-radius: 8px;" alt="股票價格圖表" />
      </div>
      `
              : ""
      }

      ${reportContent}

      <div style="margin-top: 50px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px;">
        報告生成時間: ${new Date().toLocaleString("zh-TW")} | Trading Agent v1.0
      </div>
    </div>
  `;

    const opt = {
        enableLinks: true,
        margin: [10, 10, 10, 10] as [number, number, number, number],
        filename: `${ticker}_${dateString}_analysis_report.pdf`,
        image: { type: "jpeg" as "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as "portrait" },
    };

    try {
        await html2pdf().set(opt).from(element).save();
    } catch (error) {
        console.error("❌ [PDF] Failed to generate PDF:", error);
        throw error;
    }
}
