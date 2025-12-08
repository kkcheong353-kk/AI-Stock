// Import functions from specialized modules
import { registerVendor } from "../common/interface";
import { getStock, searchStocks } from "./alpha_vantage_stock";
import { getIndicator } from "./alpha_vantage_indicator";
import { getFundamentals, getBalanceSheet, getCashflow, getIncomeStatement } from "./alpha_vantage_fundamentals";
import { getNews, getGlobalNews, getInsiderTransactions } from "./alpha_vantage_news";

// Register Alpha Vantage implementations
console.log("🔌 Registering Alpha Vantage integration...");

registerVendor("alpha_vantage", "get_stock_data", getStock);
registerVendor("alpha_vantage", "search_stocks", searchStocks); // Newly added
registerVendor("alpha_vantage", "get_indicators", getIndicator);
registerVendor("alpha_vantage", "get_fundamentals", getFundamentals);
registerVendor("alpha_vantage", "get_balance_sheet", getBalanceSheet);
registerVendor("alpha_vantage", "get_cashflow", getCashflow);
registerVendor("alpha_vantage", "get_income_statement", getIncomeStatement);
registerVendor("alpha_vantage", "get_news", getNews);
registerVendor("alpha_vantage", "get_global_news", getGlobalNews);
registerVendor("alpha_vantage", "get_insider_transactions", getInsiderTransactions);

console.log("✅ Alpha Vantage integration registered");

// Export for direct use if needed
export { getStock, searchStocks, getIndicator, getFundamentals, getBalanceSheet, getCashflow, getIncomeStatement, getNews, getGlobalNews, getInsiderTransactions };
