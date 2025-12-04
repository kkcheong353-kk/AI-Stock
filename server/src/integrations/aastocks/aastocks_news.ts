import * as cheerio from "cheerio";
import { globalCache } from "../common/cache";
import { MarketContext } from "@/types";
import { AAStocksNewsItem } from "./types";
import { makeRequestWithRetry } from "../common/utils";

/**
 * 獲取單篇新聞的詳細內容
 */
async function getNewsContent(url: string): Promise<string> {
    try {
        const html = await makeRequestWithRetry(url);
        const $ = cheerio.load(html);

        // 使用多種選擇器嘗試獲取內容
        let content = $(".newscontent5").text().trim();
        if (!content) content = $(".newsContent").text().trim();
        if (!content) content = $(".news-content").text().trim();
        if (!content) content = $(".content").text().trim();
        if (!content) content = $("article").text().trim();

        return content;
    } catch (error: any) {
        console.error(`Error fetching news content from ${url}:`, error.message);
        return "";
    }
}

/**
 * 爬取 AAStocks 個股新聞
 * @param ticker 股票代碼 (例如: 02628)
 * @param limit 新聞數量限制
 */
async function scrapeAAStocksNews(ticker: string, limit: number = 20): Promise<AAStocksNewsItem[]> {
    try {
        // 確保 ticker 是 5 位數 (AAStocks 格式通常需要)
        const formattedTicker = ticker.padStart(5, "0");
        const url = `https://www.aastocks.com/tc/stocks/analysis/stock-aafn/${formattedTicker}/0/hk-stock-news/1`;

        console.log(`📰 Fetching AAStocks news for ${formattedTicker} from ${url}`);

        const html = await makeRequestWithRetry(url);
        const $ = cheerio.load(html);
        const articles: AAStocksNewsItem[] = [];

        // 根據 AAStocks 頁面結構解析新聞
        // 遍歷所有 div，尋找 newshead4
        const newsHeads = $("div.newshead4");

        newsHeads.each((i, elem) => {
            if (articles.length >= limit) return false; // 達到限制停止

            const $elem = $(elem);
            const title = $elem.text().trim();
            let link = $elem.find("a").attr("href");

            // 獲取摘要和時間
            // 假設結構是平級的: head -> content -> time
            const summaryElem = $elem.nextAll(".newscontent4").first();
            const summary = summaryElem.text().trim();
            const timeElem = $elem.nextAll(".newstime4").first();
            const time = timeElem.text().trim();

            // 處理相對路徑
            if (link && link.startsWith("/")) {
                link = `https://www.aastocks.com${link}`;
            }

            // 只包含真正的新聞連結 (包含 /hk-stock-news)
            if (title && link && link.includes("/hk-stock-news")) {
                articles.push({
                    title,
                    link,
                    summary: summary || "",
                    time: time || "",
                    source: "AAStocks",
                });
            }
        });

        // 並行獲取每篇新聞的詳細內容
        // 注意: 為了避免過於頻繁的請求，這裡可能需要控制並發數，但既然是 fetch，我們先簡單處理
        // 如果數量多，建議分批處理
        console.log(`Found ${articles.length} articles. Fetching contents...`);

        const contentPromises = articles.map((article) => getNewsContent(article.link));
        const contents = await Promise.all(contentPromises);

        articles.forEach((article, index) => {
            article.content = contents[index];
        });

        console.log(`✅ Fetched ${articles.length} articles for AAStocks ${formattedTicker}`);
        return articles;
    } catch (error: any) {
        console.error("Error fetching AAStocks news:", error.message);
        return [];
    }
}

/**
 * 獲取新聞 (符合整合介面)
 * @param ticker 股票代碼
 * @param startDate 開始日期 (目前 AAStocks URL 結構不直接支援日期範圍過濾，此參數僅用於快取鍵或後續過濾)
 * @param endDate 結束日期
 * @param market 市場上下文
 */
export async function getNews(ticker: string, startDate: string, endDate: string, market?: MarketContext): Promise<string> {
    const cacheKey = `aastocks:news:${ticker}:${startDate}:${endDate}`;

    // 檢查快取
    const cached = await globalCache.get(cacheKey);
    if (cached) {
        console.log(`💾 Cache hit for AAStocks "${ticker}"`);
        return cached as string;
    }

    // 執行爬取
    const newsItems = await scrapeAAStocksNews(ticker);

    // 這裡可以加入日期過濾邏輯，如果需要的話
    // 但因為 AAStocks 列表頁面通常是按時間排序的最新新聞，我們直接返回

    const result = JSON.stringify(newsItems, null, 2);

    // 設定快取 (例如 15 分鐘，因為是新聞)
    // 注意: globalCache 的 set 方法可能沒有 TTL 參數，視實作而定
    globalCache.set(cacheKey, result);

    return result;
}

/**
 * 爬取 AAStocks 全球/熱門新聞
 * @param limit 新聞數量限制
 */
async function scrapeAAStocksGlobalNews(limit: number = 20): Promise<AAStocksNewsItem[]> {
    try {
        const url = `http://www.aastocks.com/tc/stocks/news/aafn/popular-news`;

        console.log(`📰 Fetching AAStocks global news from ${url}`);

        const html = await makeRequestWithRetry(url);
        const $ = cheerio.load(html);
        const articles: AAStocksNewsItem[] = [];

        // 根據分析,新聞項目使用 a[id^='cp_ucAAFNSearch_repNews_lnkNews_'] 選擇器
        const newsLinks = $("a[id^='cp_ucAAFNSearch_repNews_lnkNews_']");

        newsLinks.each((i, elem) => {
            if (articles.length >= limit) return false; // 達到限制停止

            const $elem = $(elem);
            const title = $elem.text().trim();
            let link = $elem.attr("href");

            // 處理相對路徑
            if (link && link.startsWith("/")) {
                link = `https://www.aastocks.com${link}`;
            }

            // 獲取來源和時間 (在 a 標籤之後的文字節點)
            // 格式: "AASTOCKS新聞 2025/12/04 11:00 CST" 或 "滙港資訊 2025/12/04 15:04 CST"
            let sourceAndTime = "";
            const nextNode = elem.nextSibling;
            if (nextNode && nextNode.type === "text") {
                sourceAndTime = nextNode.data?.trim() || "";
            }

            // 解析來源和時間
            let source = "AAStocks";
            let time = "";
            if (sourceAndTime) {
                // 嘗試分割來源和時間
                const parts = sourceAndTime.split(/\s+/);
                if (parts.length >= 3) {
                    source = parts[0]; // 第一部分是來源
                    time = `${parts[1]} ${parts[2]}`; // 日期和時間
                }
            }

            // 獲取摘要 (在推薦/利好/利淡 div 之後的文字)
            // 這部分比較複雜,我們需要找到下一個新聞項目之前的文字
            let summary = "";
            const parent = $elem.parent();
            if (parent) {
                // 嘗試獲取父元素的文字內容,排除標題
                const fullText = parent.text();
                const titleIndex = fullText.indexOf(title);
                if (titleIndex !== -1) {
                    // 取標題後的文字,但要排除下一個標題
                    let afterTitle = fullText.substring(titleIndex + title.length);
                    // 移除來源和時間
                    afterTitle = afterTitle.replace(sourceAndTime, "").trim();
                    // 取前200字作為摘要
                    summary = afterTitle.substring(0, 200).trim();
                }
            }

            // 只包含有效的新聞連結
            if (title && link) {
                articles.push({
                    title,
                    link,
                    summary: summary || "",
                    time: time || "",
                    source: source,
                });
            }
        });

        // 並行獲取每篇新聞的詳細內容
        console.log(`Found ${articles.length} global news articles. Fetching contents...`);

        const contentPromises = articles.map((article) => getNewsContent(article.link));
        const contents = await Promise.all(contentPromises);

        articles.forEach((article, index) => {
            article.content = contents[index];
        });

        console.log(`✅ Fetched ${articles.length} global news articles from AAStocks`);
        return articles;
    } catch (error: any) {
        console.error("Error fetching AAStocks global news:", error.message);
        return [];
    }
}

/**
 * 獲取全球/熱門新聞 (符合整合介面)
 * @param currDate 當前日期 (用於快取鍵)
 * @param lookBackDays 回溯天數 (AAStocks 不支援此參數,僅用於快取鍵)
 * @param limit 新聞數量限制
 * @param market 市場上下文
 */
export async function getGlobalNews(currDate: string, lookBackDays: number = 7, limit: number = 20, market?: MarketContext): Promise<string> {
    const cacheKey = `aastocks:global_news:${currDate}:${lookBackDays}:${limit}`;

    // 檢查快取
    const cached = await globalCache.get(cacheKey);
    if (cached) {
        console.log(`💾 Cache hit for AAStocks global news`);
        return cached as string;
    }

    // 執行爬取
    const newsItems = await scrapeAAStocksGlobalNews(limit);

    const result = JSON.stringify(newsItems, null, 2);

    // 設定快取
    globalCache.set(cacheKey, result);

    return result;
}
