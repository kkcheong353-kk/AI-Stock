import express from "express";
import { searchStocks } from "@/services/stockSearch";
import { MarketContext, MarketType } from "@/types";

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const query = req.query.q as string;
        const marketType = req.query.market as MarketType;

        if (!query) {
            return res.status(400).json({ error: "Query parameter 'q' is required" });
        }

        // Construct minimal market context if market is provided
        let market: MarketContext | undefined;
        if (marketType) {
            market = {
                marketType: marketType,
                // Other fields are not strictly needed for search routing,
                // but we might need to populate them if routeToVendor expects them.
                // For now, let's assume partial context is enough or we'll fix it if it fails.
                // Actually, routeToVendor only uses market.marketType for checking support.
            } as MarketContext;
        }

        const results = await searchStocks(query, market);
        res.json({
            success: true,
            data: results,
        });
    } catch (error: any) {
        console.error("API Error searching stocks:", error);
        res.status(500).json({
            success: false,
            error: error.message || "Internal server error",
        });
    }
});

export default router;
