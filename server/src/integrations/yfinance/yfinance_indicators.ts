// Yahoo Finance Technical Indicators Implementation
// Calculates various technical indicators using 'technicalindicators' package

import { SMA, EMA, RSI, MACD, BollingerBands, ATR, MFI } from "technicalindicators";
import { getStockData, StockDataResponse, StockDataPoint } from "./yfinance_stock";
import { MarketContext } from "@/types";
import { formatDate, isValidDateStr } from "./yfinance_common";
import { subDays, parseISO } from "date-fns";
import { getConfigValue } from "@/config";

import { INDICATOR_DESCRIPTIONS } from "../common/constants";

/**
 * Calculate VWMA (Volume Weighted Moving Average)
 * Not available in technicalindicators package
 */
function calculateVWMA(prices: number[], volumes: number[], period: number): number[] {
    const result: number[] = [];
    // VWMA needs at least 'period' data points
    if (prices.length < period) return result;

    for (let i = 0; i < prices.length; i++) {
        if (i < period - 1) {
            // Not enough data for the first 'period-1' points
            // We can push null or just skip. technicalindicators usually skips.
            // But to align with the input array, we might want to handle it.
            // However, technicalindicators returns an array that aligns with the END of the input.
            // So we should just calculate valid points.
            continue;
        }

        let sumPV = 0;
        let sumV = 0;
        for (let j = 0; j < period; j++) {
            const idx = i - j;
            sumPV += prices[idx] * volumes[idx];
            sumV += volumes[idx];
        }
        result.push(sumV === 0 ? 0 : sumPV / sumV);
    }
    return result;
}

/**
 * Bulk calculate indicators for a date range
 * Returns a map of date -> value
 */
export async function calculateIndicatorsBulk(symbol: string, indicator: string, currDate: string, market?: MarketContext): Promise<Record<string, string>> {
    // 1. Determine data range needed
    // We need enough history to calculate the indicator.
    // 200 SMA needs 200 days + buffer.
    // Let's fetch 2 years of data to be safe and support all indicators.
    const endDate = currDate;
    const startDate = formatDate(subDays(parseISO(currDate), 730)); // ~2 years

    // 2. Fetch Stock Data (Force JSON format)
    const stockResponse = (await getStockData(symbol, startDate, endDate, market, true)) as StockDataResponse;
    const data = stockResponse.data;

    // 3. Prepare data arrays (Filter out nulls for calculation)
    // Separation Strategy:
    // 1. Extract valid trading days (non-null) for calculation.
    // 2. Calculate indicators using the valid series.
    // 3. Map results back to the original date range.

    const validData = data.filter((d) => d.close !== null && d.high !== null && d.low !== null && d.open !== null && d.volume !== null) as {
        date: string;
        open: number;
        high: number;
        low: number;
        close: number;
        volume: number;
    }[];

    if (validData.length === 0) {
        return {};
    }

    const closes = validData.map((d) => d.close);
    const highs = validData.map((d) => d.high);
    const lows = validData.map((d) => d.low);
    const volumes = validData.map((d) => d.volume);

    let results: number[] = [];
    let offset = 0; // How many initial points are missing in the result (relative to validData)

    // 4. Calculate Indicator
    switch (indicator) {
        case "close_50_sma":
            results = SMA.calculate({ period: 50, values: closes });
            offset = 50 - 1;
            break;
        case "close_200_sma":
            results = SMA.calculate({ period: 200, values: closes });
            offset = 200 - 1;
            break;
        case "close_10_ema":
            results = EMA.calculate({ period: 10, values: closes });
            offset = 10 - 1;
            break;
        case "macd":
        case "macds":
        case "macdh":
            const macdRes = MACD.calculate({
                values: closes,
                fastPeriod: 12,
                slowPeriod: 26,
                signalPeriod: 9,
                SimpleMAOscillator: false,
                SimpleMASignal: false,
            });
            // MACD result is an array of objects {MACD, signal, histogram}
            // Offset is usually slowPeriod + signalPeriod - 2? Or just slowPeriod - 1?
            // technicalindicators MACD output length = input length - (slowPeriod + signalPeriod - 2)
            // Actually it seems it starts emitting after slowPeriod.
            // Let's align by end.
            offset = closes.length - macdRes.length;

            if (indicator === "macd") results = macdRes.map((r) => r.MACD || 0);
            else if (indicator === "macds") results = macdRes.map((r) => r.signal || 0);
            else if (indicator === "macdh") results = macdRes.map((r) => r.histogram || 0);
            break;
        case "rsi":
            results = RSI.calculate({ period: 14, values: closes });
            offset = 14; // RSI usually needs period + 1? or just period.
            // Library documentation says: length = input.length - period
            offset = closes.length - results.length;
            break;
        case "boll":
        case "boll_ub":
        case "boll_lb":
            const bbRes = BollingerBands.calculate({ period: 20, values: closes, stdDev: 2 });
            offset = closes.length - bbRes.length;

            if (indicator === "boll") results = bbRes.map((r) => r.middle);
            else if (indicator === "boll_ub") results = bbRes.map((r) => r.upper);
            else if (indicator === "boll_lb") results = bbRes.map((r) => r.lower);
            break;
        case "atr":
            results = ATR.calculate({ period: 14, high: highs, low: lows, close: closes });
            offset = closes.length - results.length;
            break;
        case "vwma":
            results = calculateVWMA(closes, volumes, 20); // Assuming 20 period for VWMA as standard? Python code didn't specify period in key, but usually it's 20.
            // Wait, Python code key is just "vwma". Let's assume 20.
            offset = closes.length - results.length;
            break;
        case "mfi":
            results = MFI.calculate({ high: highs, low: lows, close: closes, volume: volumes, period: 14 });
            offset = closes.length - results.length;
            break;
        default:
            throw new Error(`Indicator ${indicator} not supported`);
    }

    // 5. Map results to dates
    const resultMap: Record<string, string> = {};

    // The results align with the END of the validData array.
    // So result[0] corresponds to validData[offset]
    // result[i] corresponds to validData[offset + i]

    for (let i = 0; i < results.length; i++) {
        const dataIdx = offset + i;
        if (dataIdx < validData.length) {
            const date = validData[dataIdx].date;
            resultMap[date] = results[i].toFixed(2); // Format to 2 decimal places
        }
    }

    return resultMap;
}

/**
 * Get indicator values for a specific window
 */
export async function getIndicatorsWindow(symbol: string, indicator: string, currDate: string, lookBackDays: number, market?: MarketContext): Promise<string> {
    if (!INDICATOR_DESCRIPTIONS[indicator]) {
        throw new Error(`Indicator ${indicator} is not supported.`);
    }

    try {
        // Calculate bulk
        const indicatorData = await calculateIndicatorsBulk(symbol, indicator, currDate, market);

        // Generate date range
        const endDateDt = parseISO(currDate);
        const startDateDt = subDays(endDateDt, lookBackDays);

        const dataFormatIndicator = await getConfigValue<string>("DATA_FORMAT_INDICATOR");
        if (dataFormatIndicator === "csv") {
            let resultStr = "";
            let currentDt = endDateDt; // Start from end (newest) to match Python output usually?
            // Python output: "date: value\n"
            // The Python code iterates: while current_dt >= before (descending order)

            while (currentDt >= startDateDt) {
                const dateStr = formatDate(currentDt);

                // Check if we have data
                let value = "N/A";
                if (indicatorData[dateStr]) {
                    value = indicatorData[dateStr];
                } else {
                    // Check if it's a weekend?
                    // For now just N/A
                    value = "N/A: Not a trading day (weekend or holiday)";
                }

                resultStr += `${dateStr}: ${value}\n`;
                currentDt = subDays(currentDt, 1);
            }

            const description = INDICATOR_DESCRIPTIONS[indicator];
            return `## ${indicator} values from ${formatDate(startDateDt)} to ${currDate}:\n\n${resultStr}\n\n${description}`;
        } else {
            // Default to JSON
            const data: { date: string; value: string }[] = [];
            let currentDt = endDateDt;
            while (currentDt >= startDateDt) {
                const dateStr = formatDate(currentDt);
                const value = indicatorData[dateStr] || "N/A";
                data.push({ date: dateStr, value });
                currentDt = subDays(currentDt, 1);
            }
            return JSON.stringify({
                indicator,
                startDate: formatDate(startDateDt),
                endDate: currDate,
                data,
                description: INDICATOR_DESCRIPTIONS[indicator],
            });
        }
    } catch (error: any) {
        console.error(`Error calculating indicator ${indicator}:`, error);
        return `Error calculating ${indicator}: ${error.message}`;
    }
}

/**
 * Get single indicator value
 */
export async function getIndicator(symbol: string, indicator: string, currDate: string, market?: MarketContext): Promise<string> {
    try {
        const data = await calculateIndicatorsBulk(symbol, indicator, currDate, market);
        const value = data[currDate] || "";

        const dataFormatIndicator = await getConfigValue<string>("DATA_FORMAT_INDICATOR");
        if (dataFormatIndicator === "csv") {
            return `${currDate},${value}`;
        } else {
            // Default to JSON
            return JSON.stringify({ date: currDate, value: value });
        }
    } catch (error) {
        return "";
    }
}
