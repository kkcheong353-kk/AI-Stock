import { Request, Response } from "express";
import { MarketSettings } from "../models/MarketSettings";
import { marketConfigService } from "../services/MarketConfigService";

// 獲取市場設定
export const getMarkets = async (req: Request, res: Response) => {
    try {
        let settings = await MarketSettings.findOne();
        if (!settings) {
            settings = await createDefaultSettings();
        }
        res.json({ markets: settings.markets });
    } catch (error: any) {
        console.error("Error fetching markets:", error);
        res.status(500).json({ error: error.message });
    }
};

// 更新市場設定
export const updateMarketSettings = async (req: Request, res: Response) => {
    try {
        const { markets } = req.body;

        const settings = await MarketSettings.findOne();
        if (!settings) {
            return res.status(404).json({ error: "System settings not found" });
        }

        settings.markets = markets;
        settings.version += 1;
        await settings.save();

        // 🆕 刷新快取,確保前端更新後立即生效
        await marketConfigService.refreshCache();

        res.json({ markets: settings.markets }); // Return standard format
    } catch (error: any) {
        console.error("Error updating market settings:", error);
        res.status(500).json({ error: error.message });
    }
};

// 建立預設設定
async function createDefaultSettings() {
    const defaultSettings = new MarketSettings({
        markets: [
            {
                code: "US",
                name: "美股",
                nameEn: "US Stock",
                enabled: true,
                priority: 1,
                aliases: [],
                tradingHours: {
                    open: "09:30",
                    close: "16:00",
                    timezone: "America/New_York",
                    preMarketStart: "04:00",
                    postMarketEnd: "20:00",
                },
                currency: "USD",
                exchanges: ["NASDAQ", "NYSE"],
                is24x7: false,
                category: "stock",
                symbolConfig: {
                    suffix: "",
                    validationPattern: "^[A-Z]{1,5}$",
                    validationMessage: "Invalid US stock symbol format (e.g., AAPL)",
                    example: "AAPL",
                },
                uiConfig: {
                    severity: "success",
                },
            },
            {
                code: "HK",
                name: "港股",
                nameEn: "Hong Kong Stock",
                enabled: true,
                priority: 2,
                aliases: [],
                tradingHours: {
                    open: "09:30",
                    close: "16:00",
                    timezone: "Asia/Hong_Kong",
                    preMarketStart: "09:00",
                    postMarketEnd: "16:10",
                },
                currency: "HKD",
                exchanges: ["HKEX"],
                is24x7: false,
                category: "stock",
                symbolConfig: {
                    suffix: ".HK",
                    validationPattern: "^\\d{1,5}(\\.HK)?$",
                    validationMessage: "Invalid HK stock symbol format (e.g., 00700)",
                    example: "00700",
                },
                uiConfig: {
                    severity: "warning",
                },
            },
            {
                code: "CN",
                name: "陸股",
                nameEn: "China Stock",
                enabled: true,
                priority: 3,
                aliases: ["SHH", "SZSE"],
                tradingHours: {
                    open: "09:30",
                    close: "15:00",
                    timezone: "Asia/Shanghai",
                    preMarketStart: "09:15",
                },
                currency: "CNY",
                exchanges: ["SSE", "SZSE"],
                is24x7: false,
                category: "stock",
                symbolConfig: {
                    suffix: ".SS",
                    validationPattern: "^\\d{6}(\\.(SS|SZ))?$",
                    validationMessage: "Invalid CN stock symbol format (e.g., 600519)",
                    example: "600519",
                },
                uiConfig: {
                    severity: "secondary",
                },
            },
            {
                code: "TW",
                name: "台股",
                nameEn: "Taiwan Stock",
                enabled: true,
                priority: 4,
                aliases: [],
                tradingHours: {
                    open: "09:00",
                    close: "13:30",
                    timezone: "Asia/Taipei",
                },
                currency: "TWD",
                exchanges: ["TWSE"],
                is24x7: false,
                category: "stock",
                symbolConfig: {
                    suffix: ".TW",
                    validationPattern: "^\\d{4}(\\.TW)?$",
                    validationMessage: "Invalid TW stock symbol format (e.g., 2330)",
                    example: "2330",
                },
                uiConfig: {
                    severity: "info",
                },
            },
            {
                code: "JP",
                name: "日股",
                nameEn: "Japan Stock",
                enabled: true,
                priority: 5,
                aliases: [],
                tradingHours: {
                    open: "09:00",
                    close: "15:00",
                    timezone: "Asia/Tokyo",
                },
                currency: "JPY",
                exchanges: ["TSE"],
                is24x7: false,
                category: "stock",
                symbolConfig: {
                    suffix: ".T",
                    validationPattern: "^\\d{4}(\\.T)?$",
                    validationMessage: "Invalid JP stock symbol format (e.g., 7203)",
                    example: "7203",
                },
                uiConfig: {
                    severity: "contrast",
                },
            },
            {
                code: "KR",
                name: "韓股",
                nameEn: "South Korea Stock",
                enabled: true,
                priority: 6,
                aliases: [],
                tradingHours: {
                    open: "09:00",
                    close: "15:30",
                    timezone: "Asia/Seoul",
                },
                currency: "KRW",
                exchanges: ["KRX"],
                is24x7: false,
                category: "stock",
                symbolConfig: {
                    suffix: ".KS",
                    validationPattern: "^\\d{6}(\\.KS)?$",
                    validationMessage: "Invalid KR stock symbol format (e.g., 005930)",
                    example: "005930",
                },
                uiConfig: {
                    severity: "contrast",
                },
            },
            {
                code: "COMMODITY",
                name: "商品",
                nameEn: "Commodity",
                enabled: true,
                priority: 7,
                aliases: [],
                tradingHours: {
                    open: "00:00",
                    close: "23:59",
                    timezone: "America/New_York",
                },
                currency: "USD",
                exchanges: ["GLOBAL"],
                is24x7: true,
                category: "commodity",
                symbolConfig: {
                    suffix: "",
                    validationPattern: "^[A-Z]{2,5}$",
                    validationMessage: "Invalid commodity symbol format (e.g., GC, CL)",
                    example: "GC",
                },
                uiConfig: {
                    severity: "warn",
                },
            },
            {
                code: "CRYPTO",
                name: "加密貨幣",
                nameEn: "Cryptocurrency",
                enabled: true,
                priority: 8,
                aliases: [],
                tradingHours: {
                    open: "00:00",
                    close: "23:59",
                    timezone: "UTC",
                },
                currency: "USD",
                exchanges: ["CRYPTO"],
                is24x7: true,
                category: "crypto",
                symbolConfig: {
                    suffix: "-USD",
                    validationPattern: "^[A-Z]{3,10}(-USD)?$",
                    validationMessage: "Invalid crypto symbol format (e.g., BTC, ETH)",
                    example: "BTC",
                },
                uiConfig: {
                    severity: "help",
                },
            },
        ],
    });

    await defaultSettings.save();
    return defaultSettings;
}
