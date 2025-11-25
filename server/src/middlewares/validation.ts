import { Request, Response, NextFunction } from "express";
import { MarketType } from "../types/market";

export const validateAnalyzeRequest = (req: Request, res: Response, next: NextFunction) => {
    const { ticker, date, marketType } = req.body;
    if (!ticker || !date || !marketType) {
        return res.status(400).json({ error: "Ticker, date, and marketType are required" });
    }
    if (!Object.values(MarketType).includes(marketType)) {
        return res.status(400).json({ error: "Invalid market type" });
    }
    next();
};