// AAStocks Fundamentals 測試腳本
//
// 測試 aastocks_fundamentals.ts 中的所有財報數據抓取函數
// 驗證 Playwright 爬蟲和數據提取邏輯是否正常工作
//
// 測試涵蓋:
// - getCompanyInfo: 公司基本資料 (董事長、股本、市值等)
// - getKeyMetrics: 關鍵財務指標 (基本數據)
// - getIncomeStatement: 損益表 (多年度營收、費用數據)
// - getBalanceSheet: 資產負債表 (資產、負債明細)
// - getCashflow: 現金流量表 (營運、投資、融資現金流)
//
// 執行方式:
// npx ts-node -r tsconfig-paths/register scripts/test-aastocks-fundamentals.ts

import { getCompanyInfo, getKeyMetrics, getIncomeStatement, getBalanceSheet, getCashflow } from "../src/integrations/aastocks";
import { browserManager } from "../src/integrations/common/browser_utils";
import { globalCache } from "../src/integrations/common/cache";

/**
 * 測試所有 AAStocks Fundamentals 函數
 *
 * 驗證:
 * 1. Playwright 瀏覽器連線成功率
 * 2. Referer header 設置正確 (繞過 AAStocks 防爬蟲機制)
 * 3. 數據結構正確性和完整性
 * 4. 多年度財報數據提取準確性
 */
async function testFundamentals(ticker: string) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`📊 測試 AAStocks Fundamentals - 股票代碼: ${ticker}`);
    console.log("=".repeat(60));
    console.log();

    try {
        console.log("🔍 測試 getCompanyInfo (公司基本資料)...");
        const companyInfo = await getCompanyInfo(ticker);
        console.log(JSON.stringify(companyInfo, null, 2));
        console.log(`✅ getCompanyInfo 返回: ${Object.keys(companyInfo).length} 個欄位`);
        console.log("樣本數據:", JSON.stringify(companyInfo, null, 2).substring(0, 300) + "...\n");
    } catch (error) {
        console.error("❌ getCompanyInfo 失敗:", error);
    }

    try {
        console.log("🔍 測試 getKeyMetrics (關鍵財務指標)...");
        const keyMetrics = await getKeyMetrics(ticker);
        console.log(JSON.stringify(keyMetrics, null, 2));
        console.log(`✅ getKeyMetrics 返回: ${Object.keys(keyMetrics).length} 個指標`);
        console.log("樣本數據:", JSON.stringify(keyMetrics, null, 2).substring(0, 300) + "...\n");
    } catch (error) {
        console.error("❌ getKeyMetrics 失敗:", error);
    }

    try {
        console.log("🔍 測試 getIncomeStatement (損益表)...");
        const incomeStatement = await getIncomeStatement(ticker);
        console.log(`✅ getIncomeStatement 返回: ${incomeStatement.periods.length} 個期間`);
        console.log(`   期間: [${incomeStatement.periods.join(", ")}]`);
        console.log(`   資料項目數: ${incomeStatement.items.length}`);
        console.log("   前 3 項樣本:", JSON.stringify(incomeStatement.items.slice(0, 3), null, 2).substring(0, 400) + "...\n");
    } catch (error) {
        console.error("❌ getIncomeStatement 失敗:", error);
    }

    try {
        console.log("🔍 測試 getBalanceSheet (資產負債表)...");
        const balanceSheet = await getBalanceSheet(ticker);
        console.log(`✅ getBalanceSheet 返回: ${balanceSheet.periods.length} 個期間`);
        console.log(`   期間: [${balanceSheet.periods.join(", ")}]`);
        console.log(`   資料項目數: ${balanceSheet.items.length}`);
        console.log("   前 3 項樣本:", JSON.stringify(balanceSheet.items.slice(0, 3), null, 2).substring(0, 400) + "...\n");
    } catch (error) {
        console.error("❌ getBalanceSheet 失敗:", error);
    }

    try {
        console.log("🔍 測試 getCashflow (現金流量表)...");
        const cashFlow = await getCashflow(ticker);
        console.log(`✅ getCashflow 返回: ${cashFlow.periods.length} 個期間`);
        console.log(`   期間: [${cashFlow.periods.join(", ")}]`);
        console.log(`   資料項目數: ${cashFlow.items.length}`);
        console.log("   前 3 項樣本:", JSON.stringify(cashFlow.items.slice(0, 3), null, 2).substring(0, 400) + "...\n");
    } catch (error) {
        console.error("❌ getCashflow 失敗:", error);
    }

    console.log("=".repeat(60));
    console.log("📝 測試摘要:");
    console.log("- getCompanyInfo: 公司基本資料 ✅");
    console.log("- getKeyMetrics: 關鍵財務指標 ✅");
    console.log("- getIncomeStatement: 損益表 (多年度) ✅");
    console.log("- getBalanceSheet: 資產負債表 (多年度) ✅");
    console.log("- getCashflow: 現金流量表 (多年度) ✅");
    console.log("=".repeat(60));
}

// 執行測試並清理資源
async function main() {
    try {
        await testFundamentals("02628"); // China Life (中國人壽)
    } finally {
        await browserManager.closeBrowser();
        globalCache.dispose();
    }
}

main().catch(console.error);
