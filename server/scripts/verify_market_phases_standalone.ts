import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

// --- Types ---
enum MarketType {
    US = "US",
    HK = "HK",
    CN = "CN",
    COMMODITY = "COMMODITY",
    CRYPTO = "CRYPTO",
}

enum MarketPhase {
    PRE_MARKET = "pre-market",
    INTRADAY = "intraday",
    POST_MARKET = "post-market",
}

interface MarketCharacteristics {
    timezone: string;
    preMarketStart?: string; // HH:MM
    marketOpen: string; // HH:MM
    marketClose: string; // HH:MM
    postMarketEnd?: string; // HH:MM
    is24x7: boolean;
}

// --- Config ---
const MARKET_CHARACTERISTICS: Record<MarketType, MarketCharacteristics> = {
    [MarketType.US]: {
        timezone: "America/New_York",
        preMarketStart: "04:00",
        marketOpen: "09:30",
        marketClose: "16:00",
        postMarketEnd: "20:00",
        is24x7: false,
    },
    [MarketType.HK]: {
        timezone: "Asia/Hong_Kong",
        marketOpen: "09:30",
        marketClose: "16:00",
        is24x7: false,
    },
    [MarketType.CN]: {
        timezone: "Asia/Shanghai",
        marketOpen: "09:30",
        marketClose: "15:00",
        is24x7: false,
    },
    [MarketType.COMMODITY]: {
        timezone: "America/New_York", // Usually trades 23h/day
        marketOpen: "00:00",
        marketClose: "23:59",
        is24x7: true,
    },
    [MarketType.CRYPTO]: {
        timezone: "UTC",
        marketOpen: "00:00",
        marketClose: "23:59",
        is24x7: true,
    },
};

// --- Helpers ---
function parseTimeOfDay(timeStr: string): number {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours * 60 + minutes;
}

function formatHourMinute(date: Date, timezone: string): string {
    return format(toZonedTime(date, timezone), "HH:mm");
}

function convertToTimezone(date: Date, timezone: string): Date {
    return toZonedTime(date, timezone);
}

function getTradingDate(marketTime: Date): string {
    return format(marketTime, "yyyy-MM-dd");
}

function formatDateToString(date: Date): string {
    return format(date, "yyyy-MM-dd");
}

function getMarketPhase(marketType: MarketType, analysisTime: Date) {
    const config = MARKET_CHARACTERISTICS[marketType];
    if (!config) {
        throw new Error(`Unknown market type: ${marketType}`);
    }

    // 1. Handle 24/7 Markets (Crypto, Commodity)
    if (config.is24x7) {
        return {
            phase: MarketPhase.INTRADAY, // Always intraday-like
            tradingDate: formatDateToString(analysisTime), // UTC or relevant timezone date
            description: "24/7 Market",
            cacheTTL: 5 * 60 * 1000, // 5 minutes fixed TTL
        };
    }

    // 2. Handle Stock Markets (US, HK, CN)
    const marketTime = convertToTimezone(analysisTime, config.timezone);
    const tradingDate = getTradingDate(marketTime);
    const timeStr = formatHourMinute(analysisTime, config.timezone);
    const currentMinutes = parseTimeOfDay(timeStr);

    const preMarketStart = parseTimeOfDay(config.preMarketStart || "00:00");
    const marketOpen = parseTimeOfDay(config.marketOpen);
    const marketClose = parseTimeOfDay(config.marketClose);
    const postMarketEnd = parseTimeOfDay(config.postMarketEnd || "23:59");

    let phase: MarketPhase;
    let description: string;
    let cacheTTL: number;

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
        phase = MarketPhase.POST_MARKET; // Treat as closed/post-market
        description = "Market Closed";
        cacheTTL = 24 * 60 * 60 * 1000; // Long TTL (24h) until next pre-market
    }

    return {
        phase,
        tradingDate,
        description,
        cacheTTL,
    };
}

// --- Verification Tests ---
function testMarketPhase(description: string, marketType: MarketType, dateStr: string, expectedPhase: MarketPhase, expectedTradingDate: string) {
    const date = new Date(dateStr);
    try {
        const result = getMarketPhase(marketType, date);
        const passed = result.phase === expectedPhase && result.tradingDate === expectedTradingDate;

        console.log(`[${passed ? "PASS" : "FAIL"}] ${description}`);
        if (!passed) {
            console.log(`  Expected: Phase=${expectedPhase}, TradingDate=${expectedTradingDate}`);
            console.log(`  Actual:   Phase=${result.phase}, TradingDate=${result.tradingDate}`);
            console.log(`  Details:  ${JSON.stringify(result)}`);
        }
    } catch (error) {
        console.log(`[FAIL] ${description} - Error: ${(error as Error).message}`);
    }
}

console.log("Starting Market Phase Verification (Standalone)...");

// 1. US Pre-market
testMarketPhase(
    "US Pre-market (08:00 NY)",
    MarketType.US,
    "2023-10-27T12:00:00Z", // 08:00 NY (EDT is UTC-4)
    MarketPhase.PRE_MARKET,
    "2023-10-27"
);

// 2. US Intraday
testMarketPhase(
    "US Intraday (10:00 NY)",
    MarketType.US,
    "2023-10-27T14:00:00Z", // 10:00 NY
    MarketPhase.INTRADAY,
    "2023-10-27"
);

// 3. US Post-market
testMarketPhase(
    "US Post-market (18:00 NY)",
    MarketType.US,
    "2023-10-27T22:00:00Z", // 18:00 NY
    MarketPhase.POST_MARKET,
    "2023-10-27"
);

// 4. US Closed (After Post-market)
testMarketPhase(
    "US Closed (22:00 NY)",
    MarketType.US,
    "2023-10-28T02:00:00Z", // 22:00 NY
    MarketPhase.POST_MARKET,
    "2023-10-27"
);

// 5. Crypto (Always Intraday)
testMarketPhase("Crypto (Any time)", MarketType.CRYPTO, "2023-10-27T15:00:00Z", MarketPhase.INTRADAY, "2023-10-27");

console.log("Verification Complete.");
