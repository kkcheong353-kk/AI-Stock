// Import functions from specialized modules
import { registerVendor } from "@/integrations/interface";
import { getStock } from "@/integrations/alpha_vantage_stock";
import { getIndicator } from "@/integrations/alpha_vantage_indicator";
import { getFundamentals, getBalanceSheet, getCashflow, getIncomeStatement } from "@/integrations/alpha_vantage_fundamentals";
import { getNews, getGlobalNews, getInsiderTransactions } from "@/integrations/alpha_vantage_news";

// Register Alpha Vantage implementations - directly use getStock like Python
registerVendor("alpha_vantage", "get_stock_data", getStock);
registerVendor("alpha_vantage", "get_indicators", getIndicator);
registerVendor("alpha_vantage", "get_fundamentals", getFundamentals);
registerVendor("alpha_vantage", "get_balance_sheet", getBalanceSheet);
registerVendor("alpha_vantage", "get_cashflow", getCashflow);
registerVendor("alpha_vantage", "get_income_statement", getIncomeStatement);
registerVendor("alpha_vantage", "get_news", getNews);
registerVendor("alpha_vantage", "get_global_news", getGlobalNews);
registerVendor("alpha_vantage", "get_insider_transactions", getInsiderTransactions);

// Export for direct use if needed
export { getStock, getIndicator, getFundamentals, getBalanceSheet, getCashflow, getIncomeStatement, getNews, getGlobalNews, getInsiderTransactions };
