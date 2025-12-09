import { Request, Response } from "express";
import { SystemSettings } from "../models/SystemSettings";

// 獲取系統設定
export const getSystemSettings = async (req: Request, res: Response) => {
    try {
        let settings = await SystemSettings.findOne();

        // 如果沒有設定,建立預設設定
        if (!settings) {
            settings = await createDefaultSettings();
        }

        res.json(settings);
    } catch (error: any) {
        console.error("Error fetching system settings:", error);
        res.status(500).json({ error: error.message });
    }
};

// 更新市場設定
export const updateMarketSettings = async (req: Request, res: Response) => {
    try {
        const { markets } = req.body;

        const settings = await SystemSettings.findOne();
        if (!settings) {
            return res.status(404).json({ error: "System settings not found" });
        }

        settings.markets = markets;
        settings.version += 1;
        await settings.save();

        res.json(settings);
    } catch (error: any) {
        console.error("Error updating market settings:", error);
        res.status(500).json({ error: error.message });
    }
};

// 更新 API 設定
export const updateAPISettings = async (req: Request, res: Response) => {
    try {
        const { api } = req.body;

        const settings = await SystemSettings.findOne();
        if (!settings) {
            return res.status(404).json({ error: "System settings not found" });
        }

        settings.api = api;
        settings.version += 1;
        await settings.save();

        res.json(settings);
    } catch (error: any) {
        console.error("Error updating API settings:", error);
        res.status(500).json({ error: error.message });
    }
};

// 建立預設設定
async function createDefaultSettings() {
    const defaultSettings = new SystemSettings({
        markets: [
            {
                code: "US",
                name: "美股",
                nameEn: "US Stock",
                enabled: true,
                priority: 1,
                aliases: [],
                tradingHours: { open: "09:30", close: "16:00", timezone: "America/New_York" },
                currency: "USD",
                exchanges: ["NASDAQ", "NYSE"],
            },
            {
                code: "HK",
                name: "港股",
                nameEn: "Hong Kong Stock",
                enabled: true,
                priority: 2,
                aliases: [],
                tradingHours: { open: "09:30", close: "16:00", timezone: "Asia/Hong_Kong" },
                currency: "HKD",
                exchanges: ["HKEX"],
            },
            {
                code: "CN",
                name: "陸股",
                nameEn: "China Stock",
                enabled: true,
                priority: 3,
                aliases: ["SHH", "SZSE"],
                tradingHours: { open: "09:30", close: "15:00", timezone: "Asia/Shanghai" },
                currency: "CNY",
                exchanges: ["SSE", "SZSE"],
            },
            {
                code: "TW",
                name: "台股",
                nameEn: "Taiwan Stock",
                enabled: true,
                priority: 4,
                aliases: [],
                tradingHours: { open: "09:00", close: "13:30", timezone: "Asia/Taipei" },
                currency: "TWD",
                exchanges: ["TWSE"],
            },
            {
                code: "JP",
                name: "日股",
                nameEn: "Japan Stock",
                enabled: true,
                priority: 5,
                aliases: [],
                tradingHours: { open: "09:00", close: "15:00", timezone: "Asia/Tokyo" },
                currency: "JPY",
                exchanges: ["TSE"],
            },
            {
                code: "KR",
                name: "韓股",
                nameEn: "South Korea Stock",
                enabled: true,
                priority: 6,
                aliases: [],
                tradingHours: { open: "09:00", close: "15:30", timezone: "Asia/Seoul" },
                currency: "KRW",
                exchanges: ["KRX"],
            },
        ],
        api: {
            alphaVantage: { apiKey: "", enabled: false, rateLimit: 5 },
            yahooFinance: { enabled: true, timeout: 5000 },
            deepSeek: { apiKey: "", model: "deepseek-chat", enabled: false },
        },
    });

    await defaultSettings.save();
    return defaultSettings;
}
