import { MarketPhase, MarketContext } from "../types/market";
import { format, toZonedTime } from "date-fns-tz";
import { marketConfigService } from "../services/MarketConfigService";

// --- Local Helper Functions (Isolated from helpers.ts) ---

function convertToTimezone(date: Date, timezone: string): Date {
    return toZonedTime(date, timezone);
}

function formatDateToString(date: Date): string {
    return date.toISOString().split("T")[0];
}

function parseTimeOfDay(timeStr: string): number {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours * 60 + minutes;
}

/**
 * Determines the market phase, trading date, and cache TTL.
 * V2 Version: Uses Database Configuration via MarketConfigService
 */
export async function getMarketPhase(marketType: string, analysisTime: Date): Promise<MarketContext> {
    // 1. Get configuration from Service (Cached)
    const marketConfig = await marketConfigService.getMarketByCode(marketType);
    const characteristics = await marketConfigService.getMarketCharacteristics(marketType);

    if (!marketConfig || !characteristics) {
        throw new Error(`Failed to get market configuration for type "${marketType}". This market may not be configured in the database.`);
    }

    // 2. Prepare Time Variables
    const marketTime = convertToTimezone(analysisTime, characteristics.timezone);
    const marketDateStr = format(marketTime, "yyyy-MM-dd");
    const marketDate = new Date(marketDateStr);
    const timeStr = format(marketTime, "HH:mm");
    const phaseTimestampStr = format(marketTime, "yy-MM-dd_HH:mm");

    // 3. Handle 24/7 Markets (Crypto, Commodity)
    if (characteristics.is24x7) {
        const tradingDateStr = formatDateToString(analysisTime);
        return {
            marketType: marketType as any,
            phase: MarketPhase.INTRADAY, // Always intraday-like
            tradingDate: new Date(tradingDateStr), // UTC 00:00:00
            tradingDateStr,
            marketDate,
            marketDateStr,
            phaseTimestamp: phaseTimestampStr,
            description: "24/7 Market",
            cacheTTL: 5 * 60 * 1000, // 5 minutes fixed TTL
            config: {
                type: marketConfig.code as any,
                suffix: marketConfig.symbolConfig.suffix,
                exchange: marketConfig.exchanges.join("/"),
                currency: marketConfig.currency,
                category: marketConfig.category,
            },
            characteristics: {
                timezone: characteristics.timezone,
                preMarketStart: characteristics.preMarketStart,
                marketOpen: characteristics.marketOpen,
                marketClose: characteristics.marketClose,
                postMarketEnd: characteristics.postMarketEnd,
                is24x7: characteristics.is24x7,
            },
        };
    }

    // 4. Handle Stock Markets
    const currentMinutes = parseTimeOfDay(timeStr);
    const dayOfWeek = marketTime.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

    const preMarketStart = parseTimeOfDay(characteristics.preMarketStart || "00:00");
    const marketOpen = parseTimeOfDay(characteristics.marketOpen);
    const marketClose = parseTimeOfDay(characteristics.marketClose);
    const postMarketEnd = parseTimeOfDay(characteristics.postMarketEnd || "23:59");

    let phase: MarketPhase;
    let description: string;
    let cacheTTL: number;
    let tradingDateStr = format(marketTime, "yyyy-MM-dd"); // Default to current calendar date

    // Check for Weekend (Saturday/Sunday)
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    if (isWeekend) {
        // Weekend Logic: Roll to Next Monday
        const daysToAdd = dayOfWeek === 6 ? 2 : 1; // Sat -> +2 (Mon), Sun -> +1 (Mon)
        const nextMonday = new Date(marketTime);
        nextMonday.setDate(marketTime.getDate() + daysToAdd);
        tradingDateStr = format(nextMonday, "yyyy-MM-dd");

        phase = MarketPhase.CLOSED;
        description = "Weekend (Closed)";
        cacheTTL = 2 * 60 * 60 * 1000; // 2 hours TTL for weekend updates
    } else {
        // Weekday Logic
        if (currentMinutes >= preMarketStart && currentMinutes < marketOpen) {
            // Pre-market
            phase = MarketPhase.PRE_MARKET;
            description = "Pre-market";
            cacheTTL = 10 * 60 * 1000; // 10 mins
        } else if (currentMinutes >= marketOpen && currentMinutes < marketClose) {
            // Intraday
            phase = MarketPhase.INTRADAY;
            description = "Intraday";
            cacheTTL = 5 * 60 * 1000; // 5 mins
        } else if (currentMinutes >= marketClose && currentMinutes < postMarketEnd) {
            // Post-market
            phase = MarketPhase.POST_MARKET;
            description = "Post-market";
            cacheTTL = 10 * 60 * 1000; // 10 mins
        } else {
            // Closed / Overnight
            if (currentMinutes < preMarketStart) {
                // Early Morning (Before Pre-market) of the CURRENT trading day
                phase = MarketPhase.CLOSED;
                description = "Market Closed (Early Morning)";
                cacheTTL = 12 * 60 * 60 * 1000; // 12 hours
            } else {
                // Late Night (After Post-market) -> Roll to Next Trading Day
                const isFriday = dayOfWeek === 5;
                const daysToAdd = isFriday ? 3 : 1; // Fri -> +3 (Mon), Mon-Thu -> +1 (Next Day)

                const nextTradingDay = new Date(marketTime);
                nextTradingDay.setDate(marketTime.getDate() + daysToAdd);
                tradingDateStr = format(nextTradingDay, "yyyy-MM-dd");

                phase = MarketPhase.CLOSED;
                description = "Market Closed (Next Day Prep)";

                if (isFriday) {
                    cacheTTL = 12 * 60 * 60 * 1000; // Weekend Logic (Short TTL) - actually set to 12h for now
                } else {
                    cacheTTL = 12 * 60 * 60 * 1000; // Weekday Night -> Long TTL
                }
            }
        }
    }

    return {
        marketType: marketType as any,
        phase,
        tradingDate: new Date(tradingDateStr),
        tradingDateStr,
        marketDate,
        marketDateStr,
        phaseTimestamp: phaseTimestampStr,
        description,
        cacheTTL,
        config: {
            type: marketConfig.code as any,
            suffix: marketConfig.symbolConfig.suffix,
            exchange: marketConfig.exchanges.join("/"),
            currency: marketConfig.currency,
            category: marketConfig.category,
        },
        characteristics: {
            timezone: characteristics.timezone,
            preMarketStart: characteristics.preMarketStart,
            marketOpen: characteristics.marketOpen,
            marketClose: characteristics.marketClose,
            postMarketEnd: characteristics.postMarketEnd,
            is24x7: characteristics.is24x7,
        },
    };
}
