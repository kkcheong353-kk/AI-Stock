// Yahoo Finance Technical Indicators Implementation
// Calculates various technical indicators using 'technicalindicators' package

import { SMA, EMA, RSI, MACD, BollingerBands, ATR, MFI } from "technicalindicators";
import { getStockData, StockDataResponse, StockDataPoint } from "./yfinance_stock";
import { MarketContext } from "@/types";
import { formatDate, isValidDateStr } from "./yfinance_common";
import { subDays, parseISO } from "date-fns";
import { ENV } from "@/config";

// Indicator descriptions (copied from Python version)
const INDICATOR_DESCRIPTIONS: Record<string, string> = {
    close_50_sma:
        "50 SMA: A medium-term trend indicator. Usage: Identify trend direction and serve as dynamic support/resistance. Tips: It lags price; combine with faster indicators for timely signals.",
    close_200_sma:
        "200 SMA: A long-term trend benchmark. Usage: Confirm overall market trend and identify golden/death cross setups. Tips: It reacts slowly; best for strategic trend confirmation rather than frequent trading entries.",
    close_10_ema:
        "10 EMA: A responsive short-term average. Usage: Capture quick shifts in momentum and potential entry points. Tips: Prone to noise in choppy markets; use alongside longer averages for filtering false signals.",
    macd: "MACD: Computes momentum via differences of EMAs. Usage: Look for crossovers and divergence as signals of trend changes. Tips: Confirm with other indicators in low-volatility or sideways markets.",
    macds: "MACD Signal: An EMA smoothing of the MACD line. Usage: Use crossovers with the MACD line to trigger trades. Tips: Should be part of a broader strategy to avoid false positives.",
    macdh: "MACD Histogram: Shows the gap between the MACD line and its signal. Usage: Visualize momentum strength and spot divergence early. Tips: Can be volatile; complement with additional filters in fast-moving markets.",
    rsi: "RSI: Measures momentum to flag overbought/oversold conditions. Usage: Apply 70/30 thresholds and watch for divergence to signal reversals. Tips: In strong trends, RSI may remain extreme; always cross-check with trend analysis.",
    boll: "Bollinger Middle: A 20 SMA serving as the basis for Bollinger Bands. Usage: Acts as a dynamic benchmark for price movement. Tips: Combine with the upper and lower bands to effectively spot breakouts or reversals.",
    boll_ub:
        "Bollinger Upper Band: Typically 2 standard deviations above the middle line. Usage: Signals potential overbought conditions and breakout zones. Tips: Confirm signals with other tools; prices may ride the band in strong trends.",
    boll_lb:
        "Bollinger Lower Band: Typically 2 standard deviations below the middle line. Usage: Indicates potential oversold conditions. Tips: Use additional analysis to avoid false reversal signals.",
    atr: "ATR: Averages true range to measure volatility. Usage: Set stop-loss levels and adjust position sizes based on current market volatility. Tips: It's a reactive measure, so use it as part of a broader risk management strategy.",
    vwma: "VWMA: A moving average weighted by volume. Usage: Confirm trends by integrating price action with volume data. Tips: Watch for skewed results from volume spikes; use in combination with other volume analyses.",
    mfi: "MFI: The Money Flow Index is a momentum indicator that uses both price and volume to measure buying and selling pressure. Usage: Identify overbought (>80) or oversold (<20) conditions and confirm the strength of trends or reversals. Tips: Use alongside RSI or MACD to confirm signals; divergence between price and MFI can indicate potential reversals.",
};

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

    // 3. Prepare data arrays
    const closes = data.map((d) => d.close);
    const highs = data.map((d) => d.high);
    const lows = data.map((d) => d.low);
    const volumes = data.map((d) => d.volume);

    let results: number[] = [];
    let offset = 0; // How many initial points are missing in the result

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

    // The results align with the END of the data array.
    // So result[0] corresponds to data[offset]
    // result[i] corresponds to data[offset + i]

    for (let i = 0; i < results.length; i++) {
        const dataIdx = offset + i;
        if (dataIdx < data.length) {
            const date = data[dataIdx].date;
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

        if (ENV.DATA_FORMAT_INDICATOR === "csv") {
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
                description: INDICATOR_DESCRIPTIONS[indicator]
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
        
        if (ENV.DATA_FORMAT_INDICATOR === "csv") {
            return `${currDate},${value}`;
        } else {
            // Default to JSON
            return JSON.stringify({ date: currDate, value: value });
        }
    } catch (error) {
        return "";
    }
}
