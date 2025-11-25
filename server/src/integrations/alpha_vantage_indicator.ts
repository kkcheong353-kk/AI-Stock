import { makeApiRequest, filterCsvByDateRange, DATA_FORMAT_INDICATOR } from "@/integrations/alpha_vantage_common";

/**
 * Retrieves technical indicator data from Alpha Vantage API.
 *
 * @param symbol - The stock symbol (e.g., "NVDA")
 * @param indicator - The indicator name (e.g., "close_50_sma")
 * @param currDate - The current date in YYYY-MM-DD format
 * @param lookBackDays - Number of days to look back
 * @param interval - Time interval (default: "daily")
 * @param timePeriod - Time period for indicators like RSI, ATR (default: 14)
 * @param seriesType - Series type (default: "close")
 * @returns Promise resolving to an object with indicator data
 *
 * Sample JSON response from Alpha Vantage API for SMA indicator:
 * ```json
 * {
 *     "Meta Data": {
 *         "1: Symbol": "NVDA",
 *         "2: Indicator": "Simple Moving Average (SMA)",
 *         "3: Last Refreshed": "2025-11-14",
 *         "4: Interval": "daily",
 *         "5: Time Period": 50,
 *         "6: Series Type": "close",
 *         "7: Time Zone": "US/Eastern"
 *     },
 *     "Technical Analysis: SMA": {
 *         "2025-11-14": {
 *             "SMA": "185.6076"
 *         },
 *         "2025-11-13": {
 *             "SMA": "185.1444"
 *         },
 *         "2025-11-12": {
 *             "SMA": "184.8402"
 *         },
 *         "2025-11-11": {
 *             "SMA": "184.3764"
 *         },
 *         "2025-11-10": {
 *             "SMA": "183.9286"
 *         },
 *         "2025-11-07": {
 *             "SMA": "183.4311"
 *         },
 *         "2025-11-06": {
 *             "SMA": "183.2712"
 *         },
 *         "2025-11-05": {
 *             "SMA": "183.1414"
 *         },
 *         "2025-11-04": {
 *             "SMA": "182.8724"
 *         },
 *         "2025-11-03": {
 *             "SMA": "182.4946"
 *         },
 *         "2025-10-31": {
 *             // ... (truncated for brevity)
 *         }
 *     }
 * }
 * ```
 *
 * Sample CSV response from Alpha Vantage API for SMA indicator:
 * timestamp,SMA
 * 2025-11-14,185.6076
 * 2025-11-13,185.1444
 * 2025-11-12,184.8402
 * 2025-11-11,184.3764
 * 2025-11-10,183.9286
 * 2025-11-07,183.4311
 * 2025-11-06,183.2712
 * 2025-11-05,183.1414
 * 2025-11-04,182.8724
 * 2025-11-03,182.4946
 */
export function getIndicator(
    symbol: string,
    indicator: string,
    currDate: string,
    lookBackDays: number,
    marketConfig?: any,
    interval: string = "daily",
    timePeriod: number = 14,
    seriesType: string = "close"
): Promise<any> {
    return new Promise(async (resolve, reject) => {
        console.log(`📊 Fetching indicator ${indicator} for ${symbol}`);

        const supportedIndicators: Record<string, [string, string | null]> = {
            close_50_sma: ["50 SMA", "close"],
            close_200_sma: ["200 SMA", "close"],
            close_10_ema: ["10 EMA", "close"],
            macd: ["MACD", "close"],
            macds: ["MACD Signal", "close"],
            macdh: ["MACD Histogram", "close"],
            rsi: ["RSI", "close"],
            boll: ["Bollinger Middle", "close"],
            boll_ub: ["Bollinger Upper Band", "close"],
            boll_lb: ["Bollinger Lower Band", "close"],
            atr: ["ATR", null],
            vwma: ["VWMA", "close"],
        };

        const indicatorDescriptions: Record<string, string> = {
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
        };

        if (!(indicator in supportedIndicators)) {
            reject(new Error(`Indicator ${indicator} is not supported. Please choose from: ${Object.keys(supportedIndicators).join(", ")}`));
            return;
        }

        const currDateDt = new Date(currDate);
        const before = new Date(currDateDt);
        before.setDate(before.getDate() - lookBackDays);

        const [, requiredSeriesType] = supportedIndicators[indicator];

        // Use the provided series_type or fall back to the required one
        let actualSeriesType = seriesType;
        if (requiredSeriesType) {
            actualSeriesType = requiredSeriesType;
        }

        try {
            let data: any;

            // Get indicator data for the period
            if (indicator === "close_50_sma") {
                data = await makeApiRequest("SMA", {
                    symbol: symbol,
                    interval,
                    time_period: "50",
                    series_type: actualSeriesType,
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (indicator === "close_200_sma") {
                data = await makeApiRequest("SMA", {
                    symbol: symbol,
                    interval,
                    time_period: "200",
                    series_type: actualSeriesType,
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (indicator === "close_10_ema") {
                data = await makeApiRequest("EMA", {
                    symbol: symbol,
                    interval,
                    time_period: "10",
                    series_type: actualSeriesType,
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (["macd", "macds", "macdh"].includes(indicator)) {
                // 所有 MACD 相關指標都使用同一個 API 調用
                data = await makeApiRequest("MACD", {
                    symbol: symbol,
                    interval,
                    series_type: actualSeriesType,
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (indicator === "rsi") {
                data = await makeApiRequest("RSI", {
                    symbol: symbol,
                    interval,
                    time_period: timePeriod.toString(),
                    series_type: actualSeriesType,
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (["boll", "boll_ub", "boll_lb"].includes(indicator)) {
                data = await makeApiRequest("BBANDS", {
                    symbol: symbol,
                    interval,
                    time_period: "20",
                    series_type: actualSeriesType,
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (indicator === "atr") {
                data = await makeApiRequest("ATR", {
                    symbol: symbol,
                    interval,
                    time_period: timePeriod.toString(),
                    datatype: DATA_FORMAT_INDICATOR,
                });
            } else if (indicator === "vwma") {
                // Alpha Vantage doesn't have direct VWMA, so we'll return an informative message
                const description = `VWMA calculation requires OHLCV data and is not directly available from Alpha Vantage API.\nThis indicator would need to be calculated from the raw stock data using volume-weighted price averaging.\n\n${indicatorDescriptions.vwma}`;
                if (DATA_FORMAT_INDICATOR === "csv") {
                    resolve(
                        `## VWMA (Volume Weighted Moving Average) for ${symbol}:\n\n${description}`
                    );
                } else {
                    resolve({
                        indicator: "VWMA",
                        symbol: symbol,
                        data: [],
                        description
                    });
                }
                return;
            } else {
                reject(new Error(`Indicator ${indicator} not implemented yet.`));
                return;
            }

            let result: any;

            if (DATA_FORMAT_INDICATOR === "csv") {
                // Parse CSV data and extract values for the date range
                const lines = data.trim().split("\n");
                if (lines.length < 2) {
                    reject(new Error(`No data returned for ${indicator}`));
                    return;
                }

                // Parse header and data
                const header = lines[0].split(",").map((col: string) => col.trim());
                console.log(`🔍 API response header for ${indicator}:`, header);
                console.log(`🔍 First few data lines:`, lines.slice(1, 3));

                // Alpha Vantage 可能使用 'timestamp' 或 'time' 作為日期列名
                let dateColIdx = header.indexOf("timestamp");
                if (dateColIdx === -1) {
                    dateColIdx = header.indexOf("time");
                }

                if (dateColIdx === -1) {
                    reject(new Error(`Date column ('timestamp' or 'time') not found in data for ${indicator}. Available columns: ${header.join(", ")}`));
                    return;
                }

                // Map internal indicator names to expected CSV column names from Alpha Vantage
                const colNameMap: Record<string, string> = {
                    macd: "MACD",
                    macds: "MACD_Signal",
                    macdh: "MACD_Hist",
                    boll: "Real Middle Band",
                    boll_ub: "Real Upper Band",
                    boll_lb: "Real Lower Band",
                    rsi: "RSI",
                    atr: "ATR",
                    close_10_ema: "EMA",
                    close_50_sma: "SMA",
                    close_200_sma: "SMA",
                };

                const targetColName = colNameMap[indicator];
                let valueColIdx: number;

                if (!targetColName) {
                    // Default to the second column if no specific mapping exists
                    valueColIdx = 1;
                } else {
                    valueColIdx = header.indexOf(targetColName);
                    if (valueColIdx === -1) {
                        reject(new Error(`Column '${targetColName}' not found for indicator '${indicator}'. Available columns: ${header.join(", ")}`));
                        return;
                    }
                }

                const resultData: Array<[Date, string]> = [];

                for (let i = 1; i < lines.length; i++) {
                    const line = lines[i].trim();
                    if (!line) continue;

                    const values = line.split(",");
                    if (values.length > valueColIdx) {
                        try {
                            const dateStr = values[dateColIdx].trim();
                            const dateDt = new Date(dateStr);

                            // Check if date is in our range
                            if (dateDt >= before && dateDt <= currDateDt) {
                                const value = values[valueColIdx].trim();
                                resultData.push([dateDt, value]);
                            }
                        } catch (error) {
                            continue;
                        }
                    }
                }

                // Sort by date and format output
                resultData.sort((a, b) => a[0].getTime() - b[0].getTime());

                let indString = "";
                for (const [dateDt, value] of resultData) {
                    indString += `${dateDt.toISOString().split("T")[0]}: ${value}\n`;
                }

                if (!indString) {
                    indString = "No data available for the specified date range.\n";
                }

                const resultStr = `## ${indicator.toUpperCase()} values from ${before.toISOString().split("T")[0]} to ${currDate}:\n\n${indString}\n\n${
                    indicatorDescriptions[indicator] || "No description available."
                }`;

                result = resultStr;
            } else {
                // JSON format processing
                // Parse JSON data and extract values for the date range
                const jsonData = typeof data === 'string' ? JSON.parse(data) : data;

                // Map indicators to their technical analysis keys and field names
                const techKeyMap: Record<string, string> = {
                    close_50_sma: "Technical Analysis: SMA",
                    close_200_sma: "Technical Analysis: SMA",
                    close_10_ema: "Technical Analysis: EMA",
                    macd: "Technical Analysis: MACD",
                    macds: "Technical Analysis: MACD",
                    macdh: "Technical Analysis: MACD",
                    rsi: "Technical Analysis: RSI",
                    boll: "Technical Analysis: BBANDS",
                    boll_ub: "Technical Analysis: BBANDS",
                    boll_lb: "Technical Analysis: BBANDS",
                    atr: "Technical Analysis: ATR",
                };

                const fieldMap: Record<string, string> = {
                    close_50_sma: "SMA",
                    close_200_sma: "SMA",
                    close_10_ema: "EMA",
                    macd: "MACD",
                    macds: "MACD_Signal",
                    macdh: "MACD_Hist",
                    rsi: "RSI",
                    boll: "Real Middle Band",
                    boll_ub: "Real Upper Band",
                    boll_lb: "Real Lower Band",
                    atr: "ATR",
                };

                const techKey = techKeyMap[indicator];
                const fieldName = fieldMap[indicator];

                if (!techKey || !jsonData[techKey]) {
                    reject(new Error(`No data found for ${indicator} in API response.`));
                    return;
                }

                const technicalData = jsonData[techKey];
                const resultData: Array<{ date: string; value: string }> = [];

                for (const [dateStr, values] of Object.entries(technicalData as Record<string, any>)) {
                    const dateDt = new Date(dateStr);
                    if (dateDt >= before && dateDt <= currDateDt) {
                        const value = values[fieldName];
                        if (value !== undefined) {
                            resultData.push({ date: dateStr, value: value.toString() });
                        }
                    }
                }

                // Sort by date
                resultData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

                result = {
                    indicator: indicator.toUpperCase(),
                    symbol,
                    data: resultData,
                    description: indicatorDescriptions[indicator] || "No description available.",
                };
            }

            resolve(result);
        } catch (error) {
            console.error(`Error getting Alpha Vantage indicator data for ${indicator}:`, error);
            reject(new Error(`Error retrieving ${indicator} data: ${(error as Error).message}`));
        }
    });
}
