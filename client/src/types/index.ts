export * from "./workflow";

export interface ChartDataPoint {
    x: number;
    y: number | number[];
}

export interface ChartSeries {
    name: string;
    type?: string;
    data: ChartDataPoint[];
    color?: string;
    strokeWidth?: number;
    dashArray?: number | number[];
    lineCap?: string;
    opacity?: number;
    showInLegend?: boolean;
    fillColor?: string;
}
