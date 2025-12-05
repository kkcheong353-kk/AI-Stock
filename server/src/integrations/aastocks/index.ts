import { registerVendor } from "../common/interface";
import { getNews, getGlobalNews } from "./aastocks_news";
import {
    getCompanyInfo,
    getKeyMetrics,
    getIncomeStatement,
    getBalanceSheet,
    getCashflow,
    getFinancialRatios,
    getDividendHistory,
    getEarningsSummary,
    getCompanyOverview,
    getShareBuyback,
    getFundamentals,
} from "./aastocks_fundamentals";

console.log("🔌 Registering AAStocks integration...");

// Phase 1: Core Financials
registerVendor("aastocks", "get_company_overview", getCompanyOverview);
registerVendor("aastocks", "get_company_info", getCompanyInfo);
registerVendor("aastocks", "get_key_metrics", getKeyMetrics);
registerVendor("aastocks", "get_fundamentals", getFundamentals);
registerVendor("aastocks", "get_income_statement", getIncomeStatement);
registerVendor("aastocks", "get_balance_sheet", getBalanceSheet);
registerVendor("aastocks", "get_cashflow", getCashflow);

// Phase 2: Advanced Data
registerVendor("aastocks", "get_financial_ratios", getFinancialRatios);
registerVendor("aastocks", "get_dividend_history", getDividendHistory);
registerVendor("aastocks", "get_earnings_summary", getEarningsSummary);
registerVendor("aastocks", "get_share_buyback", getShareBuyback);

// News
registerVendor("aastocks", "get_news", getNews);
registerVendor("aastocks", "get_global_news", getGlobalNews);

console.log("✅ AAStocks integration registered");

export {
    getNews,
    getGlobalNews,
    getCompanyInfo,
    getKeyMetrics,
    getIncomeStatement,
    getBalanceSheet,
    getCashflow,
    getFinancialRatios,
    getDividendHistory,
    getEarningsSummary,
    getCompanyOverview,
    getShareBuyback,
    getFundamentals,
};
export * from "./types";
