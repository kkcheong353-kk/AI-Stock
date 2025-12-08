// Yahoo Finance Integration Entry Point
// Registers all Yahoo Finance functions with the vendor routing system

import { registerVendor } from "../common/interface";
import { getStockData, searchStocks } from "./yfinance_stock";
import { getIndicatorsWindow, getIndicator } from "./yfinance_indicators";
import { getBalanceSheet, getCashflow, getIncomeStatement, getInsiderTransactions, getFundamentals } from "./yfinance_fundamentals";

console.log("🔌 Registering Yahoo Finance integration...");

// Register Stock Data
registerVendor("yfinance", "get_stock_data", getStockData);
registerVendor("yfinance", "search_stocks", searchStocks); // Newly added

// Register Technical Indicators
registerVendor("yfinance", "get_indicators", getIndicatorsWindow);
// Note: getIndicator (single) is not currently in the main interface routing but can be used if needed
// We might want to register it if the interface supports it, but interface.ts only lists get_indicators

// Register Fundamentals
registerVendor("yfinance", "get_fundamentals", getFundamentals);
registerVendor("yfinance", "get_balance_sheet", getBalanceSheet);
registerVendor("yfinance", "get_cashflow", getCashflow);
registerVendor("yfinance", "get_income_statement", getIncomeStatement);
registerVendor("yfinance", "get_insider_transactions", getInsiderTransactions);

console.log("✅ Yahoo Finance integration registered");
