import { computed, type Ref } from "vue";
import type { WorkflowStep } from "@/types";

interface ChartDataPoint {
    x: number;
    y: number | number[];
}

interface ChartSeries {
    name: string;
    type?: string;
    data: ChartDataPoint[];
}

interface Indicators {
    ema?: { timestamp: string; value: number }[];
    sma?: { timestamp: string; value: number }[];
    rsi?: { timestamp: string; value: number }[];
    atr?: { timestamp: string; value: number }[];
    bollinger?: {
        upper: { timestamp: string; value: number }[];
        middle: { timestamp: string; value: number }[];
        lower: { timestamp: string; value: number }[];
    };
}

export function useChart(workflow: Ref<WorkflowStep[]>) {
    // Find market analysis step
    const marketStep = computed(() => {
        return workflow.value.find((s) => s.analysisType === "market");
    });

    // Parse stock data from CSV string
    function parseStockData(csvData: string): ChartDataPoint[] {
        if (!csvData) return [];

        const lines = csvData.trim().split("\n");
        if (lines.length < 2) return [];

        return lines
            .slice(1)
            .map((line): ChartDataPoint | null => {
                const parts = line.split(",");
                // Ensure we have enough parts
                if (parts.length < 5) return null;

                const timestamp = parts[0];
                const open = parts[1];
                const high = parts[2];
                const low = parts[3];
                const close = parts[4];

                // Validate values
                if (!timestamp || !open || !high || !low || !close) {
                    return null;
                }

                const openVal = parseFloat(open);
                const highVal = parseFloat(high);
                const lowVal = parseFloat(low);
                const closeVal = parseFloat(close);

                if (isNaN(openVal) || isNaN(highVal) || isNaN(lowVal) || isNaN(closeVal)) {
                    return null;
                }

                return {
                    x: new Date(timestamp).getTime(),
                    y: [openVal, highVal, lowVal, closeVal],
                };
            })
            .filter((item): item is ChartDataPoint => item !== null);
    }

    // Parse indicators from string
    function parseIndicators(indicatorsString: string): Indicators | null {
        if (!indicatorsString) return null;

        try {
            const parsed = JSON.parse(indicatorsString);
            return {
                ema: parsed.ema || [],
                sma: parsed.sma || [],
                rsi: parsed.rsi || [],
                atr: parsed.atr || [],
                bollinger: parsed.bollinger || null,
            };
        } catch (error) {
            console.error("Failed to parse indicators:", error);
            return null;
        }
    }

    // Chart series for candlestick + indicators
    const chartSeries = computed<ChartSeries[]>(() => {
        const series: ChartSeries[] = [];
        const step = marketStep.value;

        if (!step?.report?.rawData) return series;

        // Parse indicators
        const indicators = parseIndicators(step.report.rawData.indicators || "");

        // Add technical indicators
        if (indicators) {
            // EMA
            if (indicators.ema && indicators.ema.length > 0) {
                series.push({
                    name: "EMA",
                    type: "line",
                    data: indicators.ema.map((item) => ({
                        x: new Date(item.timestamp).getTime(),
                        y: item.value,
                    })),
                });
            }

            // SMA
            if (indicators.sma && indicators.sma.length > 0) {
                series.push({
                    name: "SMA",
                    type: "line",
                    data: indicators.sma.map((item) => ({
                        x: new Date(item.timestamp).getTime(),
                        y: item.value,
                    })),
                });
            }

            // Bollinger Bands
            if (indicators.bollinger) {
                const { upper, middle, lower } = indicators.bollinger;
                if (upper && upper.length > 0) {
                    series.push({
                        name: "BB Upper",
                        type: "line",
                        data: upper.map((item) => ({
                            x: new Date(item.timestamp).getTime(),
                            y: item.value,
                        })),
                    });
                }
                if (middle && middle.length > 0) {
                    series.push({
                        name: "BB Middle",
                        type: "line",
                        data: middle.map((item) => ({
                            x: new Date(item.timestamp).getTime(),
                            y: item.value,
                        })),
                    });
                }
                if (lower && lower.length > 0) {
                    series.push({
                        name: "BB Lower",
                        type: "line",
                        data: lower.map((item) => ({
                            x: new Date(item.timestamp).getTime(),
                            y: item.value,
                        })),
                    });
                }
            }
        }

        // Add candlestick data (should be last for proper layering)
        const stockData = parseStockData(step.report.rawData.stockData || "");
        if (stockData.length > 0) {
            series.push({
                name: "價格",
                type: "candlestick",
                data: stockData,
            });
        }

        return series;
    });

    // RSI series
    const rsiSeries = computed<ChartSeries[]>(() => {
        const step = marketStep.value;
        if (!step?.report?.rawData) return [];

        const indicators = parseIndicators(step.report.rawData.indicators || "");
        if (!indicators?.rsi || indicators.rsi.length === 0) return [];

        return [
            {
                name: "RSI",
                data: indicators.rsi.map((item) => ({
                    x: new Date(item.timestamp).getTime(),
                    y: item.value,
                })),
            },
        ];
    });

    // ATR series
    const atrSeries = computed<ChartSeries[]>(() => {
        const step = marketStep.value;
        if (!step?.report?.rawData) return [];

        const indicators = parseIndicators(step.report.rawData.indicators || "");
        if (!indicators?.atr || indicators.atr.length === 0) return [];

        return [
            {
                name: "ATR",
                data: indicators.atr.map((item) => ({
                    x: new Date(item.timestamp).getTime(),
                    y: item.value,
                })),
            },
        ];
    });

    return {
        marketStep,
        chartSeries,
        rsiSeries,
        atrSeries,
    };
}
