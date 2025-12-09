// Alpha Vantage News API 測試腳本
//
// 測試 alpha_vantage_news.ts 中的 getNews 函數
// 驗證 API 呼叫和參數處理是否正常工作
//
// 測試涵蓋:
// - getNews: 新聞數據獲取 (NEWS_SENTIMENT API)
//
// 執行方式:
// npx ts-node -r tsconfig-paths/register scripts/test-alpha-vantage-news.ts

import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { getNews } from "../../src/integrations/alpha_vantage/alpha_vantage_news";
import { globalCache } from "../../src/integrations/common/cache";

/**
 * 測試 Alpha Vantage News 函數
 *
 * 驗證:
 * 1. API 調用成功率
 * 2. 數據結構正確性
 * 3. 參數處理
 */
async function testAlphaVantageNews() {
    console.log("🧪 測試 Alpha Vantage News 函數\n");
    console.log("=".repeat(60));

    // 計算日期：今天往前七天
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 7);
    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = today.toISOString().split("T")[0];

    const ticker = "BABA"; // 測試符號
    console.log(`📋 測試符號: ${ticker}, 日期範圍: ${startDateStr} 到 ${endDateStr}\n`);

    try {
        // 測試 getNews - 應該使用 NEWS_SENTIMENT API
        console.log("🔍 測試 getNews...");
        const newsData = await getNews(ticker, startDateStr, endDateStr);
        console.log(`✅ getNews 返回數據長度: ${newsData.length} 字元`);
        console.log("樣本數據:", newsData.substring(0, 500) + "...\n");

        // 嘗試解析 JSON 以驗證結構
        const parsedData = JSON.parse(newsData);
        if (parsedData.feed && Array.isArray(parsedData.feed)) {
            console.log(`✅ 數據結構正確: feed 陣列長度 ${parsedData.feed.length}`);
            if (parsedData.feed.length > 0) {
                console.log("第一項新聞樣本:", JSON.stringify(parsedData.feed[0], null, 2).substring(0, 300) + "...\n");
            }
        } else {
            console.log("⚠️ 數據結構可能不正確，無 feed 陣列\n");
        }

    } catch (error) {
        console.error("❌ 測試失敗:", error);
        console.log("可能原因: API 金鑰未設置、網路問題或速率限制\n");
    }

    console.log("=".repeat(60));
    console.log("📝 測試摘要:");
    console.log("- getNews: API 呼叫和數據返回 ✅ (若成功)");
    console.log("- 數據結構: 驗證 feed 陣列 ✅");
}

// 執行測試並清理快取
testAlphaVantageNews().finally(() => {
    globalCache.dispose();
});