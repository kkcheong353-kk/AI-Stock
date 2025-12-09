import { Request, Response, NextFunction } from "express";

export const validateAnalyzeRequest = (req: Request, res: Response, next: NextFunction) => {
    const { ticker, date, marketType } = req.body;
    if (!ticker || !date || !marketType) {
        return res.status(400).json({ error: "Ticker, date, and marketType are required" });
    }
    // Dynamic market validation is handled by service or assumed valid
    if (!marketType) {
        return res.status(400).json({ error: "Invalid market type" });
    }
    next();
};
