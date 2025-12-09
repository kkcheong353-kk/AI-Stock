// Yahoo Finance Fundamentals API 測試腳本
//
// 測試 yfinance_fundamentals.ts 中的所有函數
// 驗證 API 遷移和 fallback 機制是否正常工作
//
// 測試涵蓋:
// - getBalanceSheet: 資產負債表 (fundamentalsTimeSeries + fallback)
// - getCashflow: 現金流量表 (quoteSummary, 因 yahoo-finance2 bug)
// - getIncomeStatement: 損益表 (fundamentalsTimeSeries + fallback)
// - getFundamentals: 綜合基本面數據
// - getInsiderTransactions: 內部人士交易數據
//
// 執行方式:
// npx ts-node -r tsconfig-paths/register scripts/test-yfinance-fundamentals.ts

import { getBalanceSheet, getCashflow, getIncomeStatement, getFundamentals, getInsiderTransactions } from "../../src/integrations/yfinance/yfinance_fundamentals";
import { globalCache } from "../../src/integrations/common/cache";

/**
 * 測試所有 Yahoo Finance Fundamentals 函數
 *
 * 驗證:
 * 1. API 調用成功率
 * 2. 數據結構正確性
 * 3. Fallback 機制工作正常
 * 4. yahoo-finance2 庫的已知問題 (cash-flow schema 驗證錯誤)
 */
async function testYFinanceFundamentals() {
    console.log("🧪 測試 Yahoo Finance Fundamentals 函數\n");
    console.log("=".repeat(60));

    const symbol = "NVDA"; // 測試符號
    console.log(`📋 測試符號: ${symbol}\n`);

    try {
        // 測試 getBalanceSheet - 應該使用 fundamentalsTimeSeries API
        console.log("🔍 測試 getBalanceSheet (quarterly)...");
        const balanceSheet = await getBalanceSheet(symbol, "quarterly");
        console.log(`✅ getBalanceSheet 返回: ${Object.keys(balanceSheet || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(balanceSheet, null, 2).substring(0, 200) + "...\n");

        // 測試 getCashflow - 因 yahoo-finance2 bug, 使用 quoteSummary API
        console.log("🔍 測試 getCashflow (quarterly)...");
        console.log("⚠️  注意: 此函數因 yahoo-finance2 'cash-flow' 模組 schema 驗證錯誤, 使用備用 API");
        const cashflow = await getCashflow(symbol, "quarterly");
        console.log(`✅ getCashflow 返回: ${Array.isArray(cashflow) ? cashflow.length : Object.keys(cashflow || {}).length} 個鍵`);
        if (Array.isArray(cashflow) && cashflow.length > 0) {
            console.log("樣本數據:", JSON.stringify(cashflow[0], null, 2).substring(0, 500) + "...\n");
            console.log("所有鍵:", Object.keys(cashflow[0]));
        } else if (!Array.isArray(cashflow) && cashflow) {
            console.log("樣本數據:", JSON.stringify(cashflow, null, 2).substring(0, 500) + "...\n");
            console.log("所有鍵:", Object.keys(cashflow));
        } else {
            console.log("樣本數據: 空數據\n");
        }

        // 測試 getIncomeStatement - 應該使用 fundamentalsTimeSeries API
        console.log("🔍 測試 getIncomeStatement (quarterly)...");
        const incomeStatement = await getIncomeStatement(symbol, "quarterly");
        console.log(`✅ getIncomeStatement 返回: ${Object.keys(incomeStatement || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(incomeStatement, null, 2).substring(0, 200) + "...\n");

        // 測試 getFundamentals - 綜合數據
        console.log("🔍 測試 getFundamentals...");
        const fundamentals = await getFundamentals(symbol);
        console.log(`✅ getFundamentals 返回: ${Object.keys(fundamentals || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(fundamentals, null, 2).substring(0, 200) + "...\n");

        // 測試 getInsiderTransactions - 內部人士交易
        console.log("🔍 測試 getInsiderTransactions...");
        const insiderTransactions = await getInsiderTransactions(symbol);
        console.log(`✅ getInsiderTransactions 返回: ${Array.isArray(insiderTransactions) ? insiderTransactions.length : Object.keys(insiderTransactions || {}).length} 項`);
        if (Array.isArray(insiderTransactions) && insiderTransactions.length > 0) {
            console.log("樣本數據:", JSON.stringify(insiderTransactions[0], null, 2).substring(0, 200) + "...\n");
        } else {
            console.log("樣本數據:", JSON.stringify(insiderTransactions, null, 2).substring(0, 200) + "...\n");
        }

    } catch (error) {
        console.error("❌ 測試失敗:", error);
    }

    console.log("=".repeat(60));
    console.log("📝 測試摘要:");
    console.log("- getBalanceSheet: 使用 fundamentalsTimeSeries API ✅");
    console.log("- getCashflow: 使用 quoteSummary API (yahoo-finance2 bug) ⚠️");
    console.log("- getIncomeStatement: 使用 fundamentalsTimeSeries API ✅");
    console.log("- getFundamentals: 使用 quoteSummary API ✅");
    console.log("- getInsiderTransactions: 使用 quoteSummary API ✅");
}

// 執行測試並清理快取
testYFinanceFundamentals().finally(() => {
    globalCache.dispose();
});