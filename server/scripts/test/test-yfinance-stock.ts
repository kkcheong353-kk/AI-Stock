// 測試 yf.chart 的 endDate 是否包含當天數據
// npx ts-node -r tsconfig-paths/register scripts/test-yfinance-stock.ts

import { yf } from "../../src/integrations/yfinance/yfinance_common";
import { globalCache } from "../../src/integrations/common/cache";

async function testYFinanceEndDate() {
    console.log("🧪 測試 yf.chart 的 endDate 包含行為\n");
    console.log("=".repeat(60));

    // 測試參數：使用過去 3 天到今天
    const symbol = "2628.HK"; // 測試符號
    const today = new Date();
    const endDate = today.toISOString().split("T")[0]; // 今天 YYYY-MM-DD
    const startDate = new Date(today.setDate(today.getDate() - 3)).toISOString().split("T")[0]; // 3 天前

    console.log(`📋 測試參數: Symbol="${symbol}", Start=${startDate}, End=${endDate}\n`);

    try {
        // 直接呼叫 yf.chart 以避免快取
        const queryOptions = {
            period1: startDate,
            period2: endDate,
            // interval: '1d' // 預設每日
        };

        console.log("🔍 呼叫 yf.chart...");
        const result = (await yf.chart(symbol, queryOptions)) as any;
        const quotes = result.quotes as any[];

        if (!quotes || quotes.length === 0) {
            console.log("❌ 無數據返回");
            return;
        }

        // 檢查數據範圍
        const firstDate = quotes[0]?.date ? new Date(quotes[0].date).toISOString().split("T")[0] : "N/A";
        const lastDate = quotes[quotes.length - 1]?.date ? new Date(quotes[quotes.length - 1].date).toISOString().split("T")[0] : "N/A";

        console.log(`✅ 返回數據: ${quotes.length} 項`);
        console.log(`   第一項日期: ${firstDate}`);
        console.log(`   最後項日期: ${lastDate}`);
        console.log(`   請求 endDate: ${endDate}`);

        // 判斷是否包含 endDate 當天
        if (lastDate === endDate) {
            console.log("✅ endDate 包含當天數據");
        } else if (lastDate < endDate) {
            console.log("⚠️ endDate 不包含當天數據（最後日期小於 endDate）");
        } else {
            console.log("❓ 異常：最後日期大於 endDate");
        }

        // 印出最後幾項以供檢查
        console.log("\n📄 最後 3 項數據樣本:");
        quotes.slice(-3).forEach((quote, index) => {
            const dateStr = new Date(quote.date).toISOString().split("T")[0];
            console.log(`   ${index + 1}: ${dateStr} - Close: ${quote.close}`);
        });

    } catch (error) {
        console.error("❌ 測試失敗:", error);
    }

    console.log("\n" + "=".repeat(60));
}

// 執行測試並清理快取
testYFinanceEndDate().finally(() => {
    globalCache.dispose();
});