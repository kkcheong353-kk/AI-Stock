import { Request, Response } from "express";
import { MarketSettings } from "../models/MarketSettings";
import { marketConfigService } from "../services/marketConfigService";

// 獲取市場設定
export const getMarkets = async (req: Request, res: Response) => {
    try {
        const settings = await marketConfigService.ensureDefaultSettings();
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
