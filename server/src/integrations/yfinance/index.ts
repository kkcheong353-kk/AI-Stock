// Yahoo Finance fallback implementation
// Provides basic fallback data when Alpha Vantage is unavailable

import { registerVendor } from "../interface";
import { getStockData } from "./yfinance";

// Register Yahoo Finance as fallback
registerVendor("yfinance", "get_stock_data", getStockData);

// Export for direct use if needed
export { getStockData };