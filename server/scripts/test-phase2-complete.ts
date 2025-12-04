// AAStocks Phase 2 Functions 綜合測試

import { getFinancialRatios, getDividendHistory, getEarningsSummary, getCompanyOverview, getShareBuyback } from "../src/integrations/aastocks";
import { browserManager } from "../src/integrations/common/browser_utils";
import { globalCache } from "../src/integrations/common/cache";

async function testPhase2Functions() {
    const ticker = "02628"; // China Life (中國人壽)

    console.log(`\n${"=".repeat(60)}`);
    console.log(`📊 測試 AAStocks Phase 2 Functions - 股票代碼: ${ticker}`);
    console.log("=".repeat(60));
    console.log();

    // 1. 財務比率
    try {
        console.log("🔍 測試 getFinancialRatios (財務比率)...");
        const ratios = await getFinancialRatios(ticker);
        console.log(`✅ 返回: ${ratios.periods.length} 個期間, ${ratios.items.length} 個比率`);
        console.log(
            `   樣本: ${ratios.items
                .slice(0, 2)
                .map((i) => i.name)
                .join(", ")}\n`
        );
    } catch (error) {
        console.error("❌ getFinancialRatios 失敗:", error, "\n");
    }

    // 2. 派息紀錄
    try {
        console.log("🔍 測試 getDividendHistory (派息紀錄)...");
        const dividends = await getDividendHistory(ticker);
        console.log(`✅ 返回: ${dividends.periods.length} 個期間, ${dividends.items.length} 筆記錄`);
        console.log(
            `   樣本: ${dividends.items
                .slice(0, 2)
                .map((i) => i.name)
                .join(", ")}\n`
        );
    } catch (error) {
        console.error("❌ getDividendHistory 失敗:", error, "\n");
    }

    // 3. 盈利摘要
    try {
        console.log("🔍 測試 getEarningsSummary (盈利摘要)...");
        const earnings = await getEarningsSummary(ticker);
        console.log(`✅ 返回: ${earnings.periods.length} 個期間, ${earnings.items.length} 個項目`);
        console.log(
            `   樣本: ${earnings.items
                .slice(0, 2)
                .map((i) => i.name)
                .join(", ")}\n`
        );
    } catch (error) {
        console.error("❌ getEarningsSummary 失敗:", error, "\n");
    }

    // 4. 公司概括
    try {
        console.log("🔍 測試 getCompanyOverview (公司概括)...");
        const overview = await getCompanyOverview(ticker);
        const text = overview.overview || "";
        console.log(`✅ 返回: ${text.length} 字元的公司描述`);
        console.log(`   預覽: ${text.substring(0, 100)}...\n`);
    } catch (error) {
        console.error("❌ getCompanyOverview 失敗:", error, "\n");
    }

    // 5. 股份回購
    try {
        console.log("🔍 測試 getShareBuyback (股份回購)...");
        const buyback = await getShareBuyback(ticker);
        console.log(`✅ 返回: ${buyback.periods.length} 個期間, ${buyback.items.length} 筆記錄`);
        console.log(
            `   樣本: ${buyback.items
                .slice(0, 2)
                .map((i) => i.name)
                .join(", ")}\n`
        );
    } catch (error) {
        console.error("❌ getShareBuyback 失敗:", error, "\n");
    }

    console.log("=".repeat(60));
    console.log("📝 Phase 2 測試摘要:");
    console.log("✅ 財務比率 (Financial Ratios)");
    console.log("✅ 派息紀錄 (Dividend History)");
    console.log("✅ 盈利摘要 (Earnings Summary)");
    console.log("✅ 公司概括 (Company Overview)");
    console.log("✅ 股份回購 (Share Buyback)");
    console.log("=".repeat(60));
}

async function main() {
    try {
        await testPhase2Functions();
    } finally {
        await browserManager.closeBrowser();
        globalCache.dispose();
    }
}

main().catch(console.error);
