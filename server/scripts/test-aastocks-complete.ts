// AAStocks Fundamentals Complete Test
// 整合 Phase 1 + Phase 2 所有功能測試,並輸出完整 JSON 供核對
//
// 執行方式:
// npx ts-node -r tsconfig-paths/register scripts/test-aastocks-complete.ts

import {
    // Phase 1
    getCompanyInfo,
    getKeyMetrics,
    getIncomeStatement,
    getBalanceSheet,
    getCashflow,
    // Phase 2
    getFinancialRatios,
    getDividendHistory,
    getEarningsSummary,
    getCompanyOverview,
    getShareBuyback,
} from "../src/integrations/aastocks";
import { browserManager } from "../src/integrations/common/browser_utils";
import { globalCache } from "../src/integrations/common/cache";
import * as fs from "fs";

async function testAllFunctions(ticker: string) {
    const results: any = {
        ticker,
        testTime: new Date().toISOString(),
        phase1: {},
        phase2: {},
    };

    console.log(`\n${"=".repeat(70)}`);
    console.log(`📊 AAStocks Fundamentals Complete Test - 股票代碼: ${ticker}`);
    console.log("=".repeat(70));
    console.log();

    // ============ Phase 1 ============
    console.log("🔵 Phase 1 - 核心財務數據");
    console.log("-".repeat(70));

    // 1. Company Info
    try {
        console.log("  🔍 Testing getCompanyInfo...");
        const data = await getCompanyInfo(ticker);
        results.phase1.companyInfo = data;
        console.log(`  ✅ ${Object.keys(data).length} 個欄位`);
    } catch (error: any) {
        results.phase1.companyInfo = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 2. Key Metrics
    try {
        console.log("  🔍 Testing getKeyMetrics...");
        const data = await getKeyMetrics(ticker);
        results.phase1.keyMetrics = data;
        console.log(`  ✅ ${Object.keys(data).length} 個指標`);
    } catch (error: any) {
        results.phase1.keyMetrics = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 3. Income Statement
    try {
        console.log("  🔍 Testing getIncomeStatement...");
        const data = await getIncomeStatement(ticker);
        results.phase1.incomeStatement = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase1.incomeStatement = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 4. Balance Sheet
    try {
        console.log("  🔍 Testing getBalanceSheet...");
        const data = await getBalanceSheet(ticker);
        results.phase1.balanceSheet = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase1.balanceSheet = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 5. Cash Flow
    try {
        console.log("  🔍 Testing getCashflow...");
        const data = await getCashflow(ticker);
        results.phase1.cashFlow = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase1.cashFlow = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    console.log();

    // ============ Phase 2 ============
    console.log("🟢 Phase 2 - 擴展財務數據");
    console.log("-".repeat(70));

    // 6. Financial Ratios
    try {
        console.log("  🔍 Testing getFinancialRatios...");
        const data = await getFinancialRatios(ticker);
        results.phase2.financialRatios = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個比率`);
    } catch (error: any) {
        results.phase2.financialRatios = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 7. Dividend History
    try {
        console.log("  🔍 Testing getDividendHistory...");
        const data = await getDividendHistory(ticker);
        results.phase2.dividendHistory = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 筆記錄`);
    } catch (error: any) {
        results.phase2.dividendHistory = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 8. Earnings Summary
    try {
        console.log("  🔍 Testing getEarningsSummary...");
        const data = await getEarningsSummary(ticker);
        results.phase2.earningsSummary = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase2.earningsSummary = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 9. Company Overview
    try {
        console.log("  🔍 Testing getCompanyOverview...");
        const data = await getCompanyOverview(ticker);
        results.phase2.companyOverview = data;
        const textLength = data.overview?.length || 0;
        console.log(`  ✅ ${textLength} 字元的公司描述`);
    } catch (error: any) {
        results.phase2.companyOverview = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    // 10. Share Buyback
    try {
        console.log("  🔍 Testing getShareBuyback...");
        const data = await getShareBuyback(ticker);
        results.phase2.shareBuyback = data;
        console.log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 筆記錄`);
    } catch (error: any) {
        results.phase2.shareBuyback = { error: error.message };
        console.error(`  ❌ Error: ${error.message}`);
    }

    console.log();
    console.log("=".repeat(70));
    console.log("📝 測試完成!");
    console.log(`   Phase 1: 5 個核心功能`);
    console.log(`   Phase 2: 5 個擴展功能`);
    console.log(`   總計: 10 個功能全部測試完成 ✅`);
    console.log("=".repeat(70));

    return results;
}

async function main() {
    try {
        const ticker = "02628"; // China Life (中國人壽)
        const results = await testAllFunctions(ticker);

        // 保存完整 JSON 到檔案
        const filename = `aastocks-${ticker}-complete-${Date.now()}.json`;
        fs.writeFileSync(filename, JSON.stringify(results, null, 2));

        console.log();
        console.log(`\n📄 完整資料已保存至: ${filename}`);
        console.log(`\n📊 JSON 輸出 (前 50 行預覽):\n`);

        const jsonLines = JSON.stringify(results, null, 2).split("\n");
        console.log(jsonLines.slice(0, 50).join("\n"));

        if (jsonLines.length > 50) {
            console.log(`\n... (還有 ${jsonLines.length - 50} 行,請查看檔案)`);
        }
    } finally {
        await browserManager.closeBrowser();
        globalCache.dispose();
    }
}

main().catch(console.error);
