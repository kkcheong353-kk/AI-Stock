import { Stock, IStock } from "@/models/Stock";
import { MarketType } from "@/types";

/**
 * Class wrapping stock management services
 */
export class StockManagementService {
    /**
     * Create a new stock
     */
    async createStock(stockData: Partial<IStock>): Promise<IStock> {
        // Check if stock already exists
        const existingStock = await Stock.findOne({
            symbol: stockData.symbol,
            market: stockData.market,
        });

        if (existingStock) {
            throw new Error(`Stock ${stockData.symbol} in market ${stockData.market} already exists`);
        }

        const stock = new Stock(stockData);
        return await stock.save();
    }

    /**
     * Update an existing stock
     */
    async updateStock(id: string, updateData: Partial<IStock>): Promise<IStock | null> {
        // Remove fields that shouldn't be updated directly via this method if any
        // e.g., createdBy, searchCount might be protected logic

        return await Stock.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
    }

    /**
     * Delete a stock (soft delete preferred, but this implements hard delete for now)
     * Or actually, user might want soft delete via isActive: false
     */
    async deleteStock(id: string): Promise<IStock | null> {
        return await Stock.findByIdAndDelete(id);
    }

    /**
     * Get stock by ID
     */
    async getStockById(id: string): Promise<IStock | null> {
        return await Stock.findById(id);
    }

    /**
     * Get stock by Symbol and Market
     */
    async getStockBySymbol(symbol: string, market: MarketType): Promise<IStock | null> {
        return await Stock.findOne({ symbol, market });
    }

    /**
     * Search stocks (Admin/Management use)
     * This is different from the public intelligent search, likely more for listing
     */
    async listStocks(filter: { market?: MarketType; isActive?: boolean; search?: string }, page: number = 1, limit: number = 20): Promise<{ stocks: IStock[]; total: number; pages: number }> {
        const query: any = {};

        if (filter.market) {
            query.market = filter.market;
        }

        if (filter.isActive !== undefined) {
            query.isActive = filter.isActive;
        }

        if (filter.search) {
            // Simple regex search for admin list
            const searchRegex = new RegExp(filter.search, "i");
            query.$or = [{ symbol: searchRegex }, { name: searchRegex }, { nameEn: searchRegex }, { nameZh: searchRegex }];
        }

        const skip = (page - 1) * limit;

        const [stocks, total] = await Promise.all([Stock.find(query).sort({ symbol: 1 }).skip(skip).limit(limit), Stock.countDocuments(query)]);

        return {
            stocks,
            total,
            pages: Math.ceil(total / limit),
        };
    }
}

export const stockManagementService = new StockManagementService();
