// 測試 yfinance_fundamentals.ts 中的函數
// 測試 getBalanceSheet, getCashflow, getIncomeStatement, getFundamentals, getInsiderTransactions
// npx ts-node -r tsconfig-paths/register scripts/test-yfinance-fundamentals.ts

import { getBalanceSheet, getCashflow, getIncomeStatement, getFundamentals, getInsiderTransactions } from "../src/integrations/yfinance/yfinance_fundamentals";
import { globalCache } from "../src/integrations/common/cache";

async function testYFinanceFundamentals() {
    console.log("🧪 測試 Yahoo Finance Fundamentals 函數\n");
    console.log("=".repeat(60));

    const symbol = "AAPL"; // 測試符號
    console.log(`📋 測試符號: ${symbol}\n`);

    try {
        // 測試 getBalanceSheet
        console.log("🔍 測試 getBalanceSheet (quarterly)...");
        const balanceSheet = await getBalanceSheet(symbol, "quarterly");
        console.log(`✅ getBalanceSheet 返回: ${Object.keys(balanceSheet || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(balanceSheet, null, 2).substring(0, 200) + "...\n");

        // 測試 getCashflow
        console.log("🔍 測試 getCashflow (quarterly)...");
        const cashflow = await getCashflow(symbol, "quarterly");
        console.log(`✅ getCashflow 返回: ${Object.keys(cashflow || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(cashflow, null, 2).substring(0, 200) + "...\n");

        // 測試 getIncomeStatement
        console.log("🔍 測試 getIncomeStatement (quarterly)...");
        const incomeStatement = await getIncomeStatement(symbol, "quarterly");
        console.log(`✅ getIncomeStatement 返回: ${Object.keys(incomeStatement || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(incomeStatement, null, 2).substring(0, 200) + "...\n");

        // 測試 getFundamentals
        console.log("🔍 測試 getFundamentals...");
        const fundamentals = await getFundamentals(symbol);
        console.log(`✅ getFundamentals 返回: ${Object.keys(fundamentals || {}).length} 個鍵`);
        console.log("樣本數據:", JSON.stringify(fundamentals, null, 2).substring(0, 200) + "...\n");

        // 測試 getInsiderTransactions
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
}

// 執行測試並清理快取
testYFinanceFundamentals().finally(() => {
    globalCache.dispose();
});