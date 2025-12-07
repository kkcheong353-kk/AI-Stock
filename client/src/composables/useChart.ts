import { computed, type Ref } from "vue";
import { useTheme } from "./useTheme";
import type { WorkflowStep, ChartDataPoint, ChartSeries } from "@/types";

export function useChart(workflow: Ref<WorkflowStep[]>, ticker?: Ref<string>) {
    const { isDark } = useTheme();

    // Find market analysis step
    const marketStep = computed(() => {
        return workflow.value.find((s) => s.analysisType === "market");
    });

    // Parse stock data from CSV string
    function parseStockDataForChart(csvData: string): ChartDataPoint[] {
        try {
            const lines = csvData.trim().split("\n");

            if (lines.length < 2) {
                console.warn("⚠️ [Chart] Not enough data lines in CSV (need at least header + 1 data line)");
                return [];
            }

            const headers = lines[0]?.split(",");

            if (!headers || headers.length < 5) {
                console.warn("⚠️ [Chart] Invalid headers or not enough columns (need at least 5: timestamp,open,high,low,close)");
                return [];
            }

            const data = lines
                .slice(1)
                .map((line, index) => {
                    const values = line.split(",");

                    if (values.length < 5) {
                        console.warn(`⚠️ [Chart] Line ${index + 1} has insufficient columns:`, values.length);
                        return null;
                    }

                    const timestamp = values[0]?.trim();
                    const open = values[1]?.trim();
                    const high = values[2]?.trim();
                    const low = values[3]?.trim();
                    const close = values[4]?.trim();

                    if (!timestamp || !open || !high || !low || !close) {
                        console.warn(`⚠️ [Chart] Line ${index + 1} has missing values:`, { timestamp, open, high, low, close });
                        return null;
                    }

                    const parsedData = {
                        x: new Date(timestamp).getTime(),
                        y: [parseFloat(open), parseFloat(high), parseFloat(low), parseFloat(close)],
                    };

                    return parsedData;
                })
                .filter((item) => item !== null);

            // 按時間戳升序排序,確保圖表從左到右顯示從舊到新的數據
            data.sort((a, b) => a.x - b.x);

            return data;
        } catch (error) {
            console.error("❌ [Chart] Error parsing stock data for chart:", error);
            return [];
        }
    }

    // Parse indicators from string
    function parseIndicatorsForChart(indicatorsString: string): { [key: string]: ChartDataPoint[] } {
        const indicators: { [key: string]: { x: number; y: number }[] } = {};

        // 按 --- 分割不同指標
        const sections = indicatorsString.split("---").map((section) => section.trim());

        sections.forEach((section) => {
            const lines = section.split("\n").filter((line) => line.trim());
            if (lines.length === 0) return;

            const indicatorName = lines[0]?.replace(":", "").toLowerCase();
            if (!indicatorName) return;

            const data: { x: number; y: number }[] = [];

            // 找到數據開始行
            let dataStartIndex = -1;
            for (let i = 0; i < lines.length; i++) {
                if (lines[i]?.includes(":")) {
                    const parts = lines[i]?.split(":");
                    if (parts && parts.length === 2 && parts[1] && !isNaN(parseFloat(parts[1].trim()))) {
                        dataStartIndex = i;
                        break;
                    }
                }
            }

            if (dataStartIndex !== -1) {
                for (let i = dataStartIndex; i < lines.length; i++) {
                    const line = lines[i]?.trim();
                    if (line && line.includes(":")) {
                        const [date, value] = line.split(":").map((s) => s.trim());
                        if (date && value && !isNaN(parseFloat(value))) {
                            data.push({
                                x: new Date(date).getTime(),
                                y: parseFloat(value),
                            });
                        }
                    }
                }
            }

            if (data.length > 0) {
                // 按時間戳升序排序,確保與股價數據順序一致
                data.sort((a, b) => a.x - b.x);
                indicators[indicatorName] = data;
            }
        });

        return indicators;
    }

    // Chart series for candlestick + indicators
    const chartSeries = computed<ChartSeries[]>(() => {
        const series: ChartSeries[] = [];
        const step = marketStep.value;

        if (!step?.report?.rawData) return series;

        // Parse indicators
        const indicators = parseIndicatorsForChart(step.report.rawData.indicators || "");

        // Add technical indicators
        if (indicators.close_10_ema) {
            series.push({
                data: indicators.close_10_ema,
                name: "10日EMA",
                type: "line",
                color: "#6b7280", // 灰色
                strokeWidth: 1,
                dashArray: [2, 2], // 點線
                lineCap: "round",
                opacity: 0.5,
                showInLegend: true,
            });
        }

        if (indicators.close_50_sma) {
            series.push({
                data: indicators.close_50_sma,
                name: "50日SMA",
                type: "line",
                color: "#f97316", // 橙色
                strokeWidth: 1,
                dashArray: 0, // 實線
                lineCap: "round",
                opacity: 0.5,
                showInLegend: true,
            });
        }

        if (indicators.close_200_sma) {
            series.push({
                data: indicators.close_200_sma,
                name: "200日SMA",
                type: "line",
                color: "#dc2626", // 紅色
                strokeWidth: 1,
                dashArray: [5, 5], // 虛線
                lineCap: "round",
                opacity: 0.5,
                showInLegend: true,
            });
        }

        // Add Bollinger Bands middle line
        if (indicators.boll) {
            series.push({
                data: indicators.boll,
                name: "布林帶中線",
                type: "line",
                color: "#2196f3",
                strokeWidth: 1,
                dashArray: [10, 5, 2, 5], // 自定義虛線模式
                lineCap: "round",
                showInLegend: true,
            });
        }

        // Add Bollinger Bands area (if upper and lower bands exist)
        if (indicators.boll_ub && indicators.boll_lb) {
            // Create Bollinger Bands area data
            const bollBandData: ChartDataPoint[] = indicators.boll_ub.map((point, index) => {
                const lowerValue = indicators.boll_lb![index]?.y ?? point.y;
                return {
                    x: point.x,
                    y: [lowerValue, point.y] as number[],
                };
            });

            series.push({
                data: bollBandData,
                name: "布林帶通道",
                type: "rangeArea",
                fillColor: isDark.value ? "#1e3a8a33" : "#e3f2fd", // 深色模式: 深藍色半透明, 淺色模式: 淺藍色
                strokeWidth: 0,
                opacity: 0.9,
            });
        }

        // Add candlestick data (should be last for proper layering)
        const stockData = parseStockDataForChart(step.report.rawData.stockData || "");
        if (stockData.length > 0) {
            series.push({
                data: stockData,
                name: "價格",
                type: "candlestick",
            });
        }

        return series;
    });

    // RSI series
    const rsiSeries = computed<ChartSeries[]>(() => {
        const step = marketStep.value;
        if (!step?.report?.rawData) return [];

        const indicators = parseIndicatorsForChart(step.report.rawData.indicators || "");
        if (!indicators.rsi) return [];

        return [
            {
                data: indicators.rsi,
                name: "RSI",
                type: "line",
                color: "#6366f1", // 藍紫色
            },
        ];
    });

    // ATR series
    const atrSeries = computed<ChartSeries[]>(() => {
        const step = marketStep.value;
        if (!step?.report?.rawData) return [];

        const indicators = parseIndicatorsForChart(step.report.rawData.indicators || "");
        if (!indicators.atr) return [];

        return [
            {
                data: indicators.atr,
                name: "ATR",
                type: "line",
                color: "#f59e0b", // 橙色
            },
        ];
    });

    // MACD series
    const macdSeries = computed<ChartSeries[]>(() => {
        const step = marketStep.value;
        if (!step?.report?.rawData) return [];

        const indicators = parseIndicatorsForChart(step.report.rawData.indicators || "");

        // 需要至少有 MACD 線才顯示圖表
        if (!indicators.macd) return [];

        const series: ChartSeries[] = [];

        // MACD 柱狀圖 (如果有的話,放在最底層)
        if (indicators.macdh) {
            series.push({
                data: indicators.macdh,
                name: "MACD 柱狀圖",
                type: "bar",
                color: "#94a3b8", // 灰藍色
            });
        }

        // MACD 線
        series.push({
            data: indicators.macd,
            name: "MACD",
            type: "line",
            color: "#3b82f6", // 藍色
            strokeWidth: 2,
        });

        // MACD 信號線
        if (indicators.macds) {
            series.push({
                data: indicators.macds,
                name: "信號線",
                type: "line",
                color: "#ef4444", // 紅色
                strokeWidth: 2,
            });
        }

        return series;
    });

    // Chart options
    const chartOptions = computed(() => {
        return {
            chart: {
                type: "candlestick",
                height: 400,
                id: "main-chart",
                group: "sync-group", // 同步圖表群組
                fontFamily: "Inter, sans-serif",
                background: "transparent",
                toolbar: {
                    show: true,
                    tools: {
                        download: true,
                        selection: true,
                        zoom: true,
                        zoomin: true,
                        zoomout: true,
                        pan: true,
                        reset: true,
                    },
                },
            },
            theme: {
                mode: isDark.value ? "dark" : "light",
            },
            grid: {
                borderColor: isDark.value ? "#374151" : "#e5e7eb",
            },
            colors: chartSeries.value.map((s) => s.color || s.fillColor || "#008FFB"), // 從系列屬性動態映射顏色
            stroke: {
                width: chartSeries.value.map((s) => s.strokeWidth ?? 1), // 從系列屬性動態映射 stroke 寬度
                curve: "straight",
                dashArray: chartSeries.value.map((s) => s.dashArray ?? 0), // 虛線模式
                lineCap: chartSeries.value.map((s) => s.lineCap ?? "butt"), // 線條端點樣式
            },
            legend: {
                show: true,
                position: "top",
                horizontalAlign: "left",
                customLegendItems: chartSeries.value.filter((s) => s.showInLegend).map((s) => s.name),
                onItemHover: {
                    highlightDataSeries: true,
                },
            },
            // title: {
            //     text: `${ticker?.value || '股票'} 股票價格圖表`,
            //     align: 'left',
            //     style: {
            //         fontSize: '16px',
            //         fontWeight: 'bold',
            //         color: '#2563eb'
            //     }
            // },
            xaxis: {
                type: "datetime",
                labels: {
                    format: "yyyy-MM-dd",
                    style: {
                        colors: isDark.value ? "#9ca3af" : "#6b7280",
                    },
                },
                axisBorder: {
                    color: isDark.value ? "#374151" : "#e5e7eb",
                },
                axisTicks: {
                    color: isDark.value ? "#374151" : "#e5e7eb",
                },
            },
            yaxis: {
                tooltip: {
                    enabled: true,
                },
                labels: {
                    style: {
                        colors: isDark.value ? "#9ca3af" : "#6b7280",
                    },
                    formatter: (value: number) => {
                        if (typeof value === "number" && !isNaN(value)) {
                            return value.toFixed(2);
                        }
                        return "0.00"; // 默認值
                    },
                },
            },
            tooltip: {
                enabled: true,
                shared: true,
                intersect: false, // 不僅僅顯示交點處的數據
                followCursor: true, // 跟隨滑鼠游標
                theme: isDark.value ? "dark" : "light",
                x: {
                    format: "yyyy-MM-dd HH:mm",
                },
                custom: function ({ series, seriesIndex, dataPointIndex, w }: any) {
                    try {
                        // 如果沒有有效的數據點索引,返回空
                        if (dataPointIndex === -1) return "";

                        // 使用滑鼠位置最近的數據點來確定日期
                        let targetDate: number | null = null;
                        let targetIndex = dataPointIndex;

                        // 找到最接近滑鼠位置的數據點
                        w.config.series.forEach((s: any, index: number) => {
                            if (s.data && s.data[targetIndex]) {
                                const point = s.data[targetIndex];
                                if (point && point.x) {
                                    targetDate = point.x;
                                }
                            }
                        });

                        if (!targetDate) return "";

                        const date = new Date(targetDate).toLocaleDateString("zh-TW");
                        const bgColor = isDark.value ? "#1f2937" : "white";
                        const textColor = isDark.value ? "#f3f4f6" : "#333";
                        const borderColor = isDark.value ? "#374151" : "#ddd";

                        let tooltipContent = `<div style="padding: 10px; background: ${bgColor}; border: 1px solid ${borderColor}; border-radius: 5px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                            <div style="font-weight: bold; margin-bottom: 8px; color: ${textColor};">${date}</div>`;

                        // 顯示所有系列的數據,找到最接近日期的數據點
                        w.config.series.forEach((s: any, index: number) => {
                            if (s.data && s.data.length > 0) {
                                // 找到最接近目標日期的數據點
                                //let closestPoint: { point: any; index: number } | null = null;
                                let closestPoint: any | null = null;
                                let minDiff = Infinity;

                                s.data.forEach((point: any, idx: number) => {
                                    if (point && point.x && targetDate) {
                                        const diff = Math.abs(point.x - targetDate);
                                        if (diff < minDiff) {
                                            minDiff = diff;
                                            closestPoint = { point, index: idx };
                                        }
                                    }
                                });

                                if (closestPoint) {
                                    const value = closestPoint.point.y;
                                    const name = s.name;

                                    if (name === "價格" && Array.isArray(value)) {
                                        const [open, high, low, close] = value;
                                        tooltipContent += `<div style="margin: 4px 0; color: #2563eb;">
                                            <span style="font-weight: bold;">${name}:</span>
                                            開 $${open.toFixed(2)} 高 $${high.toFixed(2)} 低 $${low.toFixed(2)} 收 $${close.toFixed(2)}
                                        </div>`;
                                    } else if (typeof value === "number") {
                                        // 安全地獲取顏色,使用預設值作為後備
                                        const color = (w.config.colors && w.config.colors[index]) || "#008FFB";
                                        tooltipContent += `<div style="margin: 4px 0;">
                                            <span style="font-weight: bold; color: ${color};">${name}:</span> $${value.toFixed(2)}
                                        </div>`;
                                    }
                                }
                            }
                        });

                        tooltipContent += "</div>";
                        return tooltipContent;
                    } catch (error) {
                        console.error("❌ [Chart] Tooltip error:", error);
                        // 返回簡單的錯誤提示而不是讓整個 tooltip 失效
                        return `<div style="padding: 10px; background: white; border: 1px solid #ddd;">
                            <div style="color: #ef4444;">Tooltip 顯示錯誤</div>
                        </div>`;
                    }
                },
            },
            plotOptions: {
                candlestick: {
                    colors: {
                        upward: "#10b981", // 漲 - 綠色
                        downward: "#ef4444", // 跌 - 紅色
                    },
                },
            },
            fill: {
                opacity: chartSeries.value.map((s) => s.opacity ?? 1), // 從系列的 opacity 屬性映射，未定義則使用 1（不透明）
            },
        };
    });

    // RSI chart options
    const rsiChartOptions = computed(() => ({
        chart: {
            type: "line",
            height: 200,
            id: "rsi-chart",
            group: "sync-group", // 同步圖表群組
            toolbar: {
                show: false,
            },
            background: "transparent",
        },
        theme: {
            mode: isDark.value ? "dark" : "light",
        },
        grid: {
            borderColor: isDark.value ? "#374151" : "#e5e7eb",
        },
        colors: ["#6366f1"],
        stroke: {
            width: 2,
            curve: "straight",
        },
        legend: {
            show: false,
        },
        // title: {
        //     text: 'RSI (相對強弱指標)',
        //     align: 'left',
        //     style: {
        //         fontSize: '14px',
        //         fontWeight: 'bold',
        //         color: '#6366f1'
        //     }
        // },
        xaxis: {
            type: "datetime",
            labels: {
                show: false, // 隱藏 x 軸標籤，因為主圖已經顯示
            },
        },
        yaxis: {
            min: 0,
            max: 100,
            tickAmount: 4,
            labels: {
                style: {
                    colors: isDark.value ? "#9ca3af" : "#6b7280",
                },
                formatter: (value: number) => {
                    if (typeof value === "number" && !isNaN(value)) {
                        return value.toFixed(0);
                    }
                    return "0";
                },
            },
            title: {
                text: "RSI",
                style: {
                    color: "#6366f1",
                },
            },
        },
        annotations: {
            yaxis: [
                {
                    y: 70,
                    borderColor: "#ef4444",
                    label: {
                        borderColor: "#ef4444",
                        style: {
                            color: "#fff",
                            background: "#ef4444",
                        },
                        text: "超買 (70)",
                    },
                },
                {
                    y: 30,
                    borderColor: "#10b981",
                    label: {
                        borderColor: "#10b981",
                        style: {
                            color: "#fff",
                            background: "#10b981",
                        },
                        text: "超賣 (30)",
                    },
                },
            ],
        },
        tooltip: {
            enabled: true,
            theme: isDark.value ? "dark" : "light",
            x: {
                format: "yyyy-MM-dd",
            },
            y: {
                formatter: (value: number) => `RSI: ${value.toFixed(2)}`,
            },
        },
    }));

    // ATR chart options
    const atrChartOptions = computed(() => ({
        chart: {
            type: "line",
            height: 200,
            id: "atr-chart",
            group: "sync-group", // 同步圖表群組
            toolbar: {
                show: false,
            },
            background: "transparent",
        },
        theme: {
            mode: isDark.value ? "dark" : "light",
        },
        grid: {
            borderColor: isDark.value ? "#374151" : "#e5e7eb",
        },
        colors: ["#f59e0b"],
        stroke: {
            width: 2,
            curve: "straight",
        },
        legend: {
            show: false,
        },
        // title: {
        //     text: 'ATR (平均真實波幅)',
        //     align: 'left',
        //     style: {
        //         fontSize: '14px',
        //         fontWeight: 'bold',
        //         color: '#f59e0b'
        //     }
        // },
        xaxis: {
            type: "datetime",
            labels: {
                show: false, // 隱藏 x 軸標籤，因為主圖已經顯示
            },
        },
        yaxis: {
            labels: {
                style: {
                    colors: isDark.value ? "#9ca3af" : "#6b7280",
                },
                formatter: (value: number) => {
                    if (typeof value === "number" && !isNaN(value)) {
                        return value.toFixed(2);
                    }
                    return "0.00";
                },
            },
            title: {
                text: "ATR",
                style: {
                    color: "#f59e0b",
                },
            },
        },
        tooltip: {
            enabled: true,
            theme: isDark.value ? "dark" : "light",
            x: {
                format: "yyyy-MM-dd",
            },
            y: {
                formatter: (value: number) => `ATR: $${value.toFixed(2)}`,
            },
        },
    }));

    // MACD chart options
    const macdChartOptions = computed(() => ({
        chart: {
            type: "line",
            height: 200,
            id: "macd-chart",
            group: "sync-group", // 同步圖表群組
            toolbar: {
                show: false,
            },
            background: "transparent",
        },
        theme: {
            mode: isDark.value ? "dark" : "light",
        },
        grid: {
            borderColor: isDark.value ? "#374151" : "#e5e7eb",
        },
        colors: ["#94a3b8", "#3b82f6", "#ef4444"], // 柱狀圖、MACD線、信號線
        stroke: {
            width: [0, 2, 2], // 柱狀圖無邊框,線條寬度為2
            curve: "straight",
        },
        plotOptions: {
            bar: {
                columnWidth: "80%",
                colors: {
                    ranges: [
                        {
                            from: -Infinity,
                            to: 0,
                            color: "#ef4444", // 負值紅色
                        },
                        {
                            from: 0,
                            to: Infinity,
                            color: "#10b981", // 正值綠色
                        },
                    ],
                },
            },
        },
        legend: {
            show: true,
            position: "top",
            horizontalAlign: "left",
        },
        xaxis: {
            type: "datetime",
            labels: {
                show: false, // 隱藏 x 軸標籤,因為主圖已經顯示
            },
        },
        yaxis: {
            labels: {
                style: {
                    colors: isDark.value ? "#9ca3af" : "#6b7280",
                },
                formatter: (value: number) => {
                    if (typeof value === "number" && !isNaN(value)) {
                        return value.toFixed(2);
                    }
                    return "0.00";
                },
            },
            title: {
                text: "MACD",
                style: {
                    color: "#3b82f6",
                },
            },
        },
        annotations: {
            yaxis: [
                {
                    y: 0,
                    borderColor: "#6b7280",
                    strokeDashArray: 2,
                    label: {
                        borderColor: "#6b7280",
                        style: {
                            color: "#fff",
                            background: "#6b7280",
                        },
                        text: "零軸",
                    },
                },
            ],
        },
        tooltip: {
            enabled: true,
            shared: true,
            theme: isDark.value ? "dark" : "light",
            x: {
                format: "yyyy-MM-dd",
            },
            y: {
                formatter: (value: number, { seriesIndex }: any) => {
                    if (seriesIndex === 0) return `柱狀圖: ${value.toFixed(2)}`;
                    if (seriesIndex === 1) return `MACD: ${value.toFixed(2)}`;
                    if (seriesIndex === 2) return `信號線: ${value.toFixed(2)}`;
                    return value.toFixed(2);
                },
            },
        },
    }));

    return {
        marketStep,
        chartSeries,
        rsiSeries,
        atrSeries,
        macdSeries,
        chartOptions,
        rsiChartOptions,
        atrChartOptions,
        macdChartOptions,
    };
}
