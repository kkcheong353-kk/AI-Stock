import html2pdf from "html2pdf.js";
import html2canvas from "html2canvas";
import { marked } from "marked";
import dayjs from "dayjs";
import { formatDuration, formatNumber } from "./formatters";
import { normalizeMarkdown } from "./markdown";
import type { WorkflowStep, GlobalInfo } from "@/types";

export async function exportToPDF(ticker: string, date: Date, workflow: WorkflowStep[], globalInfo: GlobalInfo, chartElement: HTMLElement | null) {
    // Map workflow to analysis object structure
    const analysis = {
        marketReport: workflow.find((s) => s.analysisType === "market")?.report,
        newsReport: workflow.find((s) => s.analysisType === "news")?.report,
        fundamentalsReport: workflow.find((s) => s.analysisType === "fundamentals")?.report,
        bullReports: workflow.filter((s) => s.analysisType === "bull" && s.report).map((s) => s.report!),
        bearReports: workflow.filter((s) => s.analysisType === "bear" && s.report).map((s) => s.report!),
        investmentPlan: workflow.find((s) => s.analysisType === "research_manager")?.report,
        traderDecision: workflow.find((s) => s.analysisType === "trader")?.report,
        riskyReports: workflow.filter((s) => s.analysisType === "risky" && s.report).map((s) => s.report!),
        safeReports: workflow.filter((s) => s.analysisType === "safe" && s.report).map((s) => s.report!),
        neutralReports: workflow.filter((s) => s.analysisType === "neutral" && s.report).map((s) => s.report!),
        riskAssessment: workflow.find((s) => s.analysisType === "risk_judge")?.report,
        totalDuration: globalInfo.totalDuration,
        totalTokenUsage: globalInfo.totalTokenUsage,
    };

    if (
        !analysis.marketReport &&
        !analysis.newsReport &&
        !analysis.fundamentalsReport &&
        !analysis.bullReports.length &&
        !analysis.bearReports.length &&
        !analysis.investmentPlan &&
        !analysis.traderDecision &&
        !analysis.riskyReports.length &&
        !analysis.safeReports.length &&
        !analysis.neutralReports.length &&
        !analysis.riskAssessment
    ) {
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
    if (chartElement && analysis.marketReport?.rawData?.stockData) {
        try {
            console.log("📊 [PDF] Exporting chart image...");
            // Find the canvas inside the ApexCharts element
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

    // Generate TOC
    let toc = '<div style="margin: 20px 0; page-break-inside: avoid;"><h2 style="color: #2563eb; margin-bottom: 10px;">目錄</h2><ul style="list-style: none; padding: 0;">';
    if (analysis.newsReport) toc += '<li style="margin: 5px 0;"><a href="#news-analysis" style="color: #2563eb; text-decoration: none;">新聞分析</a></li>';
    if (analysis.fundamentalsReport) toc += '<li style="margin: 5px 0;"><a href="#fundamentals-analysis" style="color: #2563eb; text-decoration: none;">基本面分析</a></li>';
    if (analysis.bullReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#bull-debate" style="color: #2563eb; text-decoration: none;">Bull 分析師辯論</a></li>';
    if (analysis.bearReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#bear-debate" style="color: #2563eb; text-decoration: none;">Bear 分析師辯論</a></li>';
    if (analysis.investmentPlan) toc += '<li style="margin: 5px 0;"><a href="#investment-plan" style="color: #2563eb; text-decoration: none;">投資計劃</a></li>';
    if (analysis.traderDecision) toc += '<li style="margin: 5px 0;"><a href="#trader-decision" style="color: #2563eb; text-decoration: none;">Trader 決策</a></li>';
    if (analysis.riskyReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#risky-debate" style="color: #2563eb; text-decoration: none;">Risky 分析師辯論</a></li>';
    if (analysis.safeReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#safe-debate" style="color: #2563eb; text-decoration: none;">Safe 分析師辯論</a></li>';
    if (analysis.neutralReports.length > 0) toc += '<li style="margin: 5px 0;"><a href="#neutral-debate" style="color: #2563eb; text-decoration: none;">Neutral 分析師辯論</a></li>';
    if (analysis.riskAssessment) toc += '<li style="margin: 5px 0;"><a href="#risk-assessment" style="color: #2563eb; text-decoration: none;">風險評估</a></li>';
    toc += "</ul></div>";

    const dateForPDF = new Date(date);
    dateForPDF.setHours(0, 0, 0, 0);
    const dateString = dateForPDF.toISOString().split("T")[0];

    const element = document.createElement("div");
    element.innerHTML = `
    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; font-size: 14px;">
      <h1 style="text-align: center; color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px; page-break-after: avoid;">
        ${ticker} 股票分析報告 - ${dayjs(dateForPDF).format("YYYY/MM/DD")}
      </h1>
      
      <!--${toc}-->
      
      ${
          analysis.totalDuration && analysis.totalTokenUsage
              ? `
      <div style="background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 15px; margin: 20px 0; page-break-inside: avoid;">
        <h2 style="color: #0ea5e9; margin-top: 0;">分析總結</h2>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px;">
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #059669;">${formatDuration(analysis.totalDuration)}</div>
            <div style="font-size: 12px; color: #6b7280;">總處理時間</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #2563eb;">${formatNumber(analysis.totalTokenUsage.inputTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">輸入 Token</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #ea580c;">${formatNumber(analysis.totalTokenUsage.outputTokens)}</div>
            <div style="font-size: 12px; color: #6b7280;">輸出 Token</div>
          </div>
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; color: #7c3aed;">${formatNumber(analysis.totalTokenUsage.totalTokens)}</div>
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

      ${
          analysis.marketReport
              ? `
      <div id="market-analysis" style="margin: 30px 0;">
        <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">市場分析</h2>
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.marketReport.metadata.duration)} | 
          Token: ${formatNumber(analysis.marketReport.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.marketReport.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.marketReport.content)}</div>
      </div>
      `
              : ""
      }

      ${
          analysis.newsReport
              ? `
      <div id="news-analysis" style="margin: 30px 0;">
        <h2 style="color: #059669; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">新聞分析</h2>
        <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.newsReport.metadata.duration)} | 
          Token: ${formatNumber(analysis.newsReport.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.newsReport.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.newsReport.content)}</div>
      </div>
      `
              : ""
      }

      ${
          analysis.fundamentalsReport
              ? `
      <div id="fundamentals-analysis" style="margin: 30px 0;">
        <h2 style="color: #7c3aed; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">基本面分析</h2>
        <div style="background: #faf5ff; border-left: 4px solid #8b5cf6; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.fundamentalsReport.metadata.duration)} | 
          Token: ${formatNumber(analysis.fundamentalsReport.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.fundamentalsReport.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.fundamentalsReport.content)}</div>
      </div>
      `
              : ""
      }

      ${
          analysis.bullReports.length > 0
              ? `
      <div id="bull-debate" style="margin: 30px 0;">
        <h2 style="color: #059669; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Bull 分析師辯論</h2>
        ${analysis.bullReports
            .map(
                (report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #059669; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Bull 分析</h3>
          <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `
            )
            .join("")}
      </div>
      `
              : ""
      }

      ${
          analysis.bearReports.length > 0
              ? `
      <div id="bear-debate" style="margin: 30px 0;">
        <h2 style="color: #dc2626; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Bear 分析師辯論</h2>
        ${analysis.bearReports
            .map(
                (report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #dc2626; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Bear 分析</h3>
          <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `
            )
            .join("")}
      </div>
      `
              : ""
      }

      ${
          analysis.investmentPlan
              ? `
      <div id="investment-plan" style="margin: 30px 0;">
        <h2 style="color: #2563eb; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">投資計劃</h2>
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.investmentPlan.metadata.duration)} | 
          Token: ${formatNumber(analysis.investmentPlan.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.investmentPlan.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.investmentPlan.content)}</div>
      </div>
      `
              : ""
      }

      ${
          analysis.traderDecision
              ? `
      <div id="trader-decision" style="margin: 30px 0;">
        <h2 style="color: #ea580c; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Trader 決策</h2>
        <div style="background: #fff7ed; border-left: 4px solid #f97316; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.traderDecision.metadata.duration)} | 
          Token: ${formatNumber(analysis.traderDecision.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.traderDecision.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.traderDecision.content)}</div>
      </div>
      `
              : ""
      }

      ${
          analysis.riskyReports.length > 0
              ? `
      <div id="risky-debate" style="margin: 30px 0;">
        <h2 style="color: #d97706; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Risky 分析師辯論</h2>
        ${analysis.riskyReports
            .map(
                (report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #d97706; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Risky 分析</h3>
          <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `
            )
            .join("")}
      </div>
      `
              : ""
      }

      ${
          analysis.safeReports.length > 0
              ? `
      <div id="safe-debate" style="margin: 30px 0;">
        <h2 style="color: #059669; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Safe 分析師辯論</h2>
        ${analysis.safeReports
            .map(
                (report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #059669; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Safe 分析</h3>
          <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `
            )
            .join("")}
      </div>
      `
              : ""
      }

      ${
          analysis.neutralReports.length > 0
              ? `
      <div id="neutral-debate" style="margin: 30px 0;">
        <h2 style="color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">Neutral 分析師辯論</h2>
        ${analysis.neutralReports
            .map(
                (report, index) => `
        <div style="margin: 20px 0;">
          <h3 style="color: #6b7280; font-size: 16px; page-break-after: avoid;">第 ${index + 1} 輪 Neutral 分析</h3>
          <div style="background: #f9fafb; border-left: 4px solid #9ca3af; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
            處理時間: ${formatDuration(report.metadata.duration)} | 
            Token: ${formatNumber(report.metadata.tokenUsage.totalTokens)} | 
            平均對數概率: ${report.metadata.avgLogprobs}
          </div>
          <div style="line-height: 1.6;">${createPaginatedContent(report.content)}</div>
        </div>
        `
            )
            .join("")}
      </div>
      `
              : ""
      }

      ${
          analysis.riskAssessment
              ? `
      <div id="risk-assessment" style="margin: 30px 0;">
        <h2 style="color: #dc2626; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px; page-break-after: avoid;">風險評估</h2>
        <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; margin: 10px 0; font-size: 12px; page-break-after: avoid;">
          處理時間: ${formatDuration(analysis.riskAssessment.metadata.duration)} | 
          Token: ${formatNumber(analysis.riskAssessment.metadata.tokenUsage.totalTokens)} | 
          平均對數概率: ${analysis.riskAssessment.metadata.avgLogprobs}
        </div>
        <div style="line-height: 1.6;">${createPaginatedContent(analysis.riskAssessment.content)}</div>
      </div>
      `
              : ""
      }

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
