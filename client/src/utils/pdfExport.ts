import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import dayjs from "dayjs";
import { formatDuration, formatNumber } from "./formatters";
import type { WorkflowStep, AnalysisMetaInfo } from "@/types";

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

// Helper to load font
async function loadFont(url: string): Promise<string> {
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    // Convert ArrayBuffer to binary string
    let binary = "";
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]!);
    }
    // Convert binary string to base64
    return window.btoa(binary);
}

export async function exportToPDF(
    analysisMetaInfo: AnalysisMetaInfo,
    workflow: WorkflowStep[],
    stockChartRef: any | null,
    rsiChartRef?: any | null,
    atrChartRef?: any | null,
    macdChartRef?: any | null
) {
    // Filter completed steps with reports
    const completedSteps = workflow.filter((step) => step.status === "completed" && step.report);

    if (completedSteps.length === 0) {
        throw new Error("沒有可導出的報告");
    }

    // Use current export time for the PDF filename
    const exportDate = new Date();
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    try {
        // Load and add fonts
        const [fontRegular, fontBold] = await Promise.all([loadFont("/fonts/NotoSansTC-Regular.ttf"), loadFont("/fonts/NotoSansTC-Bold.ttf")]);

        doc.addFileToVFS("NotoSansTC-Regular.ttf", fontRegular);
        doc.addFileToVFS("NotoSansTC-Bold.ttf", fontBold);

        doc.addFont("NotoSansTC-Regular.ttf", "NotoSansTC", "normal");
        doc.addFont("NotoSansTC-Bold.ttf", "NotoSansTC", "bold");

        doc.setFont("NotoSansTC", "normal");

        // PDF Layout Constants
        const margin = 15;
        const pageWidth = 210;
        const pageHeight = 297;
        const contentWidth = pageWidth - margin * 2;
        const lineHeight = 7; // mm
        let cursorY = margin;

        // Helper: Add Title
        const addTitle = (text: string, color: string = "#2563eb") => {
            if (cursorY + 15 > pageHeight - margin) {
                doc.addPage();
                cursorY = margin;
            }
            doc.setFontSize(16);
            doc.setFont("NotoSansTC", "bold");
            doc.setTextColor(color);
            doc.text(text, margin, cursorY);

            // Underline
            const textWidth = doc.getTextWidth(text);
            doc.setDrawColor(color);
            doc.setLineWidth(0.5);
            doc.line(margin, cursorY + 2, margin + textWidth, cursorY + 2);

            doc.setFont("NotoSansTC", "normal");
            cursorY += 6;
        };

        // Helper: Add Chart using ApexCharts dataURI (避免切換整個頁面主題)
        const addChart = async (chartRef: any, title: string, color: string): Promise<void> => {
            try {
                // 獲取 ApexCharts 實例
                const chartInstance = chartRef?.chart;
                if (!chartInstance) {
                    console.warn(`⚠️ [PDF] Chart instance not found for ${title}`);
                    return;
                }

                // Check if we need a new page
                const estimatedHeight = title === "股票價格圖表" ? 100 : 60;
                if (cursorY + estimatedHeight > pageHeight - margin) {
                    doc.addPage();
                    cursorY = margin;
                }

                addTitle(title, color);

                // 保存當前主題設定
                const originalThemeMode = chartInstance.opts?.theme?.mode;
                const isDarkMode = originalThemeMode === "dark";

                // 保存原始 series 資料 (用於恢復布林帶顏色)
                const originalSeries = chartInstance.opts?.series || [];
                const originalFillColors = chartInstance.opts?.fill?.colors;

                try {
                    // 如果是深色模式,臨時切換為淺色
                    if (isDarkMode) {
                        // 找到布林帶的索引
                        const bbandIndex = originalSeries.findIndex((s: any) => s.name === "布林帶通道");

                        // 準備新的 fill colors 陣列
                        const newFillColors = originalSeries.map((s: any, index: number) => {
                            if (index === bbandIndex) {
                                return "#e3f2fd"; // 淺色布林帶
                            }
                            return s.color || s.fillColor || "#008FFB";
                        });

                        // 更新主題和 fill colors
                        // updateOptions(options, redrawPaths, animate)
                        // - redrawPaths: 是否重新繪製路徑 (false = 提高性能)
                        // - animate: 是否使用動畫效果 (false = 立即更新)
                        await chartInstance.updateOptions(
                            {
                                theme: {
                                    mode: "light",
                                },
                                fill: {
                                    colors: newFillColors,
                                },
                            },
                            false,
                            false
                        );

                        // 等待圖表完全重新渲染
                        await new Promise((resolve) => setTimeout(resolve, 100));
                    }

                    // 使用 ApexCharts 的 dataURI 方法匯出圖表
                    const result = await chartInstance.dataURI({
                        scale: 2, // 高解析度
                        width: 800, // 固定寬度以確保品質
                    });

                    if (result && result.imgURI) {
                        const imgData = result.imgURI;
                        const imgProps = doc.getImageProperties(imgData);
                        const pdfImgHeight = (imgProps.height * contentWidth) / imgProps.width;

                        doc.addImage(imgData, "PNG", margin, cursorY, contentWidth, pdfImgHeight);
                        cursorY += pdfImgHeight + 10;
                    }
                } finally {
                    // 恢復原始主題和 fill colors
                    if (isDarkMode) {
                        await chartInstance.updateOptions(
                            {
                                theme: {
                                    mode: "dark",
                                },
                                fill: {
                                    colors: originalFillColors,
                                },
                            },
                            false,
                            false
                        );
                    }
                }
            } catch (error) {
                console.error(`❌ [PDF] Failed to export ${title}:`, error);
            }
        };

        // Helper: Draw Rich Text (handles bold and wrapping)
        const drawRichText = (text: string, fontSize: number = 10, color: string = "#374151") => {
            doc.setFontSize(fontSize);
            doc.setTextColor(color);

            // Split by bold markers: **text**
            // The regex captures the delimiters so we can identify them
            const segments = text.split(/(\*\*.*?\*\*)/g);

            let currentX = margin;

            for (const segment of segments) {
                if (!segment) continue;

                let isBold = false;
                let content = segment;

                if (segment.startsWith("**") && segment.endsWith("**")) {
                    isBold = true;
                    content = segment.slice(2, -2); // Remove **
                }

                doc.setFont("NotoSansTC", isBold ? "bold" : "normal");

                // Character-level wrapping for CJK support
                let buffer = "";
                let bufferStartX = currentX;

                for (const char of content) {
                    const charWidth = doc.getTextWidth(char);

                    if (currentX + charWidth > margin + contentWidth) {
                        // Flush buffer
                        if (buffer) {
                            doc.text(buffer, bufferStartX, cursorY);
                        }

                        // New line
                        cursorY += lineHeight;
                        if (cursorY > pageHeight - margin) {
                            doc.addPage();
                            cursorY = margin;
                        }

                        // Reset for new line
                        currentX = margin;
                        bufferStartX = margin;
                        buffer = char;
                        currentX += charWidth;
                    } else {
                        buffer += char;
                        currentX += charWidth;
                    }
                }

                // Flush remaining buffer
                if (buffer) {
                    doc.text(buffer, bufferStartX, cursorY);
                }
            }
        };

        // --- Title Page ---
        doc.outline.add(null, "報告首頁", { pageNumber: 1 });

        // Main Title
        doc.setFontSize(20);
        doc.setFont("NotoSansTC", "bold");
        doc.setTextColor("#2563eb");
        const marketType = analysisMetaInfo.marketType || "未指定";
        const ticker = analysisMetaInfo.ticker || "未知";
        const tradingDate = analysisMetaInfo.tradingDateStr ? dayjs(analysisMetaInfo.tradingDateStr).format("YYYY/MM/DD") : "未指定";
        const titleText = `${ticker} 股票分析報告 - ${tradingDate}`;
        const titleX = (pageWidth - doc.getTextWidth(titleText)) / 2;
        doc.text(titleText, titleX, cursorY);
        doc.setDrawColor("#2563eb");
        doc.setLineWidth(1);
        doc.line(margin, cursorY + 5, pageWidth - margin, cursorY + 5);
        cursorY += 20;
        doc.setFont("NotoSansTC", "normal");

        // Analysis Info Section
        doc.setFillColor("#f8fafc");
        doc.setDrawColor("#e2e8f0");
        doc.roundedRect(margin, cursorY, contentWidth, 50, 3, 3, "FD");

        cursorY += 8;
        doc.setFontSize(12);
        doc.setFont("NotoSansTC", "bold");
        doc.setTextColor("#1e293b");
        doc.text("分析資訊", margin + 5, cursorY);
        doc.setFont("NotoSansTC", "normal");

        cursorY += 8;
        const infoColWidth = contentWidth / 3;

        const drawInfo = (label: string, value: string, x: number) => {
            doc.setFontSize(9);
            doc.setTextColor("#64748b");
            doc.text(label, x, cursorY);

            doc.setFontSize(10);
            doc.setTextColor("#1e293b");
            doc.text(value, x, cursorY + 5);
        };

        drawInfo("市場類型", analysisMetaInfo.marketType || "未指定", margin + 5);
        drawInfo("交易日期", tradingDate, margin + 5 + infoColWidth);
        drawInfo("分析提案", analysisMetaInfo.proposal || "無", margin + 5 + infoColWidth * 2);

        cursorY += 15;
        drawInfo("風險等級", analysisMetaInfo.riskLevel !== null ? analysisMetaInfo.riskLevel.toString() : "-", margin + 5);
        drawInfo("建立時間", analysisMetaInfo.createdAt ? dayjs(analysisMetaInfo.createdAt).format("YYYY/MM/DD HH:mm") : "-", margin + 5 + infoColWidth);
        drawInfo("匯出時間", dayjs(exportDate).format("YYYY/MM/DD HH:mm"), margin + 5 + infoColWidth * 2);

        cursorY += 20;

        // Summary Section
        if (analysisMetaInfo.totalDuration && analysisMetaInfo.totalTokenUsage) {
            doc.setFillColor("#f0f9ff");
            doc.setDrawColor("#0ea5e9");
            doc.roundedRect(margin, cursorY, contentWidth, 35, 3, 3, "FD");

            cursorY += 10;
            doc.setFontSize(14);
            doc.setFont("NotoSansTC", "bold");
            doc.setTextColor("#0ea5e9");
            doc.text("分析總結", margin + 5, cursorY);
            doc.setFont("NotoSansTC", "normal");

            cursorY += 10;
            const colWidth = contentWidth / 4;

            const drawStat = (label: string, value: string, color: string, x: number) => {
                doc.setFontSize(16);
                doc.setFont("NotoSansTC", "bold");
                doc.setTextColor(color);
                const valWidth = doc.getTextWidth(value);
                doc.text(value, x + (colWidth - valWidth) / 2, cursorY);

                doc.setFontSize(9);
                doc.setFont("NotoSansTC", "normal");
                doc.setTextColor("#6b7280");
                const lblWidth = doc.getTextWidth(label);
                doc.text(label, x + (colWidth - lblWidth) / 2, cursorY + 6);
            };

            drawStat("總處理時間", formatDuration(analysisMetaInfo.totalDuration), "#059669", margin);
            drawStat("輸入 Token", formatNumber(analysisMetaInfo.totalTokenUsage.inputTokens), "#2563eb", margin + colWidth);
            drawStat("輸出 Token", formatNumber(analysisMetaInfo.totalTokenUsage.outputTokens), "#ea580c", margin + colWidth * 2);
            drawStat("總 Token", formatNumber(analysisMetaInfo.totalTokenUsage.totalTokens), "#7c3aed", margin + colWidth * 3);

            cursorY += 25;
        }

        // --- Charts ---
        // Export all available charts
        doc.addPage();
        cursorY = margin;
        doc.outline.add(null, "圖表", { pageNumber: doc.getNumberOfPages() });

        if (stockChartRef) {
            await addChart(stockChartRef, "股票價格圖表", "#2563eb");
        }

        if (rsiChartRef) {
            await addChart(rsiChartRef, "RSI 指標圖表", "#6366f1");
        }

        if (atrChartRef) {
            await addChart(atrChartRef, "ATR 指標圖表", "#f59e0b");
        }

        if (macdChartRef) {
            await addChart(macdChartRef, "MACD 指標圖表", "#3b82f6");
        }

        // --- Workflow Steps ---
        for (const step of completedSteps) {
            doc.addPage();
            cursorY = margin;

            doc.outline.add(null, step.label, { pageNumber: doc.getNumberOfPages() });

            const style = getStepStyle(step.analysisType);

            // Step Title
            addTitle(step.label, style.color);

            // Metadata
            if (step.report?.metadata) {
                const meta = step.report.metadata;
                doc.setFillColor(style.bg);
                doc.setDrawColor(style.border);
                doc.rect(margin, cursorY, contentWidth, 12, "F"); // Background
                doc.setFillColor(style.border);
                doc.rect(margin, cursorY, 2, 12, "F"); // Left border

                doc.setFontSize(9);
                doc.setTextColor("#374151");
                const metaText = `處理時間: ${formatDuration(meta.duration)} | Token: ${formatNumber(meta.tokenUsage.totalTokens)} | 平均對數概率: ${meta.avgLogprobs || "N/A"}`;
                doc.text(metaText, margin + 5, cursorY + 8);

                cursorY += 18;
            }

            // Content
            if (step.report?.content) {
                let textContent = step.report.content
                    .replace(/#{1,6}\s?/g, "") // Remove headers
                    // .replace(/\*\*/g, "")   // Keep bold markers!
                    .replace(/\*/g, "") // Remove italic
                    .replace(/`/g, "") // Remove code blocks
                    .replace(/\[(.*?)\]\(.*?\)/g, "$1"); // Remove links, keep text

                // Split by newlines to handle list items and paragraphs correctly
                const lines = textContent.split("\n");

                for (const line of lines) {
                    // Handle empty lines (paragraph spacing)
                    if (!line.trim()) {
                        cursorY += lineHeight * 0.5; // Add half line height for empty lines
                        if (cursorY > pageHeight - margin) {
                            doc.addPage();
                            cursorY = margin;
                        }
                        continue;
                    }

                    // Draw the line (handles wrapping within the line)
                    drawRichText(line.trim(), 10, "#374151");

                    // Move to next line after finishing the current line
                    cursorY += lineHeight;
                    if (cursorY > pageHeight - margin) {
                        doc.addPage();
                        cursorY = margin;
                    }
                }
            }
        }

        // Footer
        const totalPages = doc.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(9);
            doc.setFont("NotoSansTC", "normal");
            doc.setTextColor(156, 163, 175); // gray-400
            doc.text(`第 ${i} 頁 / 共 ${totalPages} 頁`, pageWidth / 2, pageHeight - 10, { align: "center" });
        }

        doc.save(`${marketType}_${ticker}_analysis_report_${tradingDate}.pdf`);
    } catch (error) {
        console.error("❌ [PDF] Failed to generate PDF:", error);
        throw error;
    }
}
