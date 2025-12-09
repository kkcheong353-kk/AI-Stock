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
    getFundamentals,
} from "../../src/integrations/aastocks";
import { browserManager } from "../../src/integrations/common/browser_utils";
import { globalCache } from "../../src/integrations/common/cache";
import * as fs from "fs";
import * as path from "path";

const LOG_DIR = path.join("logs", "test");
const LOG_FILE = path.join(LOG_DIR, "test_aastocks_log.txt");

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
}

function log(message: string = "") {
    console.log(message);
    try {
        fs.appendFileSync(LOG_FILE, message + "\n", "utf8");
    } catch (e) {
        // Ignore file write errors
    }
}

function logError(message: string = "") {
    console.error(message);
    try {
        fs.appendFileSync(LOG_FILE, "[ERROR] " + message + "\n", "utf8");
    } catch (e) {
        // Ignore file write errors
    }
}

async function testAllFunctions(ticker: string) {
    // Clear log file
    if (fs.existsSync(LOG_FILE)) {
        fs.unlinkSync(LOG_FILE);
    }

    const results: any = {
        ticker,
        testTime: new Date().toISOString(),
        phase1: {},
        phase2: {},
    };

    log(`\n${"=".repeat(70)}`);
    log(`📊 AAStocks Fundamentals Complete Test - 股票代碼: ${ticker}`);
    log("=".repeat(70));
    log("");

    // ============ Phase 1 ============
    log("🔵 Phase 1 - 核心財務數據");
    log("-".repeat(70));

    // 1. Company Info
    try {
        log("  🔍 Testing getCompanyInfo...");
        const data = await getCompanyInfo(ticker);
        results.phase1.companyInfo = data;
        log(`  ✅ ${Object.keys(data).length} 個欄位`);
    } catch (error: any) {
        results.phase1.companyInfo = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 2. Key Metrics
    try {
        log("  🔍 Testing getKeyMetrics...");
        const data = await getKeyMetrics(ticker);
        results.phase1.keyMetrics = data;
        log(`  ✅ ${Object.keys(data).length} 個指標`);
    } catch (error: any) {
        results.phase1.keyMetrics = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 3. Income Statement
    try {
        log("  🔍 Testing getIncomeStatement...");
        const data = await getIncomeStatement(ticker);
        results.phase1.incomeStatement = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase1.incomeStatement = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 4. Balance Sheet
    try {
        log("  🔍 Testing getBalanceSheet...");
        const data = await getBalanceSheet(ticker);
        results.phase1.balanceSheet = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase1.balanceSheet = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 5. Cash Flow
    try {
        log("  🔍 Testing getCashflow...");
        const data = await getCashflow(ticker);
        results.phase1.cashFlow = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase1.cashFlow = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    log("");

    // ============ Phase 2 ============
    log("🟢 Phase 2 - 擴展財務數據");
    log("-".repeat(70));

    // 6. Financial Ratios
    try {
        log("  🔍 Testing getFinancialRatios...");
        const data = await getFinancialRatios(ticker);
        results.phase2.financialRatios = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個比率`);
    } catch (error: any) {
        results.phase2.financialRatios = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 7. Dividend History
    try {
        log("  🔍 Testing getDividendHistory...");
        const data = await getDividendHistory(ticker);
        results.phase2.dividendHistory = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 筆記錄`);
    } catch (error: any) {
        results.phase2.dividendHistory = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 8. Earnings Summary
    try {
        log("  🔍 Testing getEarningsSummary...");
        const data = await getEarningsSummary(ticker);
        results.phase2.earningsSummary = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 個項目`);
    } catch (error: any) {
        results.phase2.earningsSummary = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 9. Company Overview
    try {
        log("  🔍 Testing getCompanyOverview...");
        const data = await getCompanyOverview(ticker);
        results.phase2.companyOverview = data;
        log(`  ✅ ${Object.keys(data).length} 個欄位`);
        Object.entries(data).forEach(([key, value]) => {
            log(`    - ${key}: ${value.substring(0, 50)}${value.length > 50 ? "..." : ""}`);
        });
    } catch (error: any) {
        results.phase2.companyOverview = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 10. Share Buyback
    try {
        log("  🔍 Testing getShareBuyback...");
        const data = await getShareBuyback(ticker);
        results.phase2.shareBuyback = data;
        log(`  ✅ ${data.periods.length} 個期間, ${data.items.length} 筆記錄`);
    } catch (error: any) {
        results.phase2.shareBuyback = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    // 11. Fundamentals Aggregation
    try {
        log("  🔍 Testing getFundamentals (Aggregation)...");
        const data = await getFundamentals(ticker);
        results.phase2.fundamentals = data;
        log(`  ✅ Aggregated Data:`);
        log(`    - Company Info: ${Object.keys(data.companyInfo).length} fields`);
        log(`    - Company Overview: ${Object.keys(data.companyOverview).length} fields`);
        log(`    - Key Metrics: ${Object.keys(data.keyMetrics).length} metrics`);
    } catch (error: any) {
        results.phase2.fundamentals = { error: error.message };
        logError(`  ❌ Error: ${error.message}`);
    }

    log("");
    log("=".repeat(70));
    log("📝 測試完成!");
    log(`   Phase 1: 5 個核心功能`);
    log(`   Phase 2: 5 個擴展功能`);
    log(`   總計: 10 個功能全部測試完成 ✅`);
    log("=".repeat(70));

    return results;
}

async function main() {
    try {
        const ticker = "00945"; // Manulife
        const results = await testAllFunctions(ticker);

        // 保存完整 JSON 到檔案
        // 保存完整 JSON 到檔案
        const filename = path.join(LOG_DIR, `aastocks-${ticker}-complete-${Date.now()}.json`);
        fs.writeFileSync(filename, JSON.stringify(results, null, 2));

        log("");
        log(`\n📄 完整資料已保存至: ${filename}`);
        log(`\n📊 JSON 輸出 (前 50 行預覽):\n`);

        const jsonLines = JSON.stringify(results, null, 2).split("\n");
        log(jsonLines.slice(0, 50).join("\n"));

        if (jsonLines.length > 50) {
            log(`\n... (還有 ${jsonLines.length - 50} 行,請查看檔案)`);
        }
    } finally {
        await browserManager.closeBrowser();
        globalCache.dispose();
    }
}

main().catch((err) => logError(err));
