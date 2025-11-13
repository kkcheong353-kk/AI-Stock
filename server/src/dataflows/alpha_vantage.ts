// Import functions from specialized modules
import { registerVendor } from "./interface";
import { getStock } from "./alpha_vantage_stock";
import { getIndicator } from "./alpha_vantage_indicator";

// Register Alpha Vantage implementations - directly use getStock like Python
registerVendor("alpha_vantage", "get_stock_data", getStock);
registerVendor("alpha_vantage", "get_indicators", getIndicator);

// Export for direct use if needed
export { getStock, getIndicator };
