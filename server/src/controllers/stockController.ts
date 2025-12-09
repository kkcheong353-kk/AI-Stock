import { Request, Response } from "express";
import { stockManagementService } from "@/services/stockManagement";
import { MarketType } from "@/types";

export class StockController {
    /**
     * Create a new stock
     */
    async createStock(req: Request, res: Response) {
        try {
            const stockData = req.body;
            // Basic validation could go here or using middleware like express-validator
            const stock = await stockManagementService.createStock(stockData);
            res.status(201).json({
                success: true,
                message: "Stock created successfully",
                data: stock,
            });
        } catch (error: any) {
            console.error("Error creating stock:", error);
            res.status(400).json({
                success: false,
                error: error.message,
            });
        }
    }

    /**
     * Update an existing stock
     */
    async updateStock(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const updateData = req.body;
            const stock = await stockManagementService.updateStock(id, updateData);

            if (!stock) {
                return res.status(404).json({
                    success: false,
                    error: "Stock not found",
                });
            }

            res.json({
                success: true,
                message: "Stock updated successfully",
                data: stock,
            });
        } catch (error: any) {
            console.error("Error updating stock:", error);
            res.status(400).json({
                success: false,
                error: error.message,
            });
        }
    }

    /**
     * Delete a stock
     */
    async deleteStock(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const stock = await stockManagementService.deleteStock(id);

            if (!stock) {
                return res.status(404).json({
                    success: false,
                    error: "Stock not found",
                });
            }

            res.json({
                success: true,
                message: "Stock deleted successfully",
            });
        } catch (error: any) {
            console.error("Error deleting stock:", error);
            res.status(500).json({
                success: false,
                error: error.message,
            });
        }
    }

    /**
     * Get stock by ID
     */
    async getStock(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const stock = await stockManagementService.getStockById(id);

            if (!stock) {
                return res.status(404).json({
                    success: false,
                    error: "Stock not found",
                });
            }

            res.json({
                success: true,
                data: stock,
            });
        } catch (error: any) {
            console.error("Error getting stock:", error);
            res.status(500).json({
                success: false,
                error: error.message,
            });
        }
    }

    /**
     * List stocks with pagination and filtering
     */
    async listStocks(req: Request, res: Response) {
        try {
            const { market, isActive, search, page = 1, limit = 20 } = req.query;

            const filter: any = {};

            if (market) filter.market = market as MarketType;
            if (isActive !== undefined) filter.isActive = isActive === "true";
            if (search) filter.search = search as string;

            const result = await stockManagementService.listStocks(filter, Number(page), Number(limit));

            res.json({
                success: true,
                data: {
                    stocks: result.stocks,
                    pagination: {
                        total: result.total,
                        page: Number(page),
                        limit: Number(limit),
                        pages: result.pages,
                    },
                },
            });
        } catch (error: any) {
            console.error("Error listing stocks:", error);
            res.status(500).json({
                success: false,
                error: error.message,
            });
        }
    }
}

export const stockController = new StockController();
