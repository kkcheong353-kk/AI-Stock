// Google News scraping utilities with fallback strategies
// Port of Python googlenews_utils.py to TypeScript

import * as cheerio from "cheerio";
import Parser from "rss-parser";
import { globalCache } from "../common/cache";
import { MarketContext } from "@/types";
import { getConfigValue } from "@/config/env";

// Multiple selector strategies for resilience against HTML changes
const SELECTORS = {
    container: ["div.Gx5Zad", "div.SoaBEf", "div.WlydOe", "article"],
    title: [".UFvD1", "div.MBeuO", "h3.zBAuLc", "h3"],
    snippet: [".H66NU", ".GI74Re", ".st", "div.Y3v8qd"],
    date: [".UK5aid", ".LfVVr", "time", "span.f"],
    source: [".BamJPe", ".NUnG9d span", "cite", "span.xQ82C"],
    next: ["#pnnext", "a[aria-label='Next page']", "a[aria-label='Next']", "td.d6cvqb > a"],
};

export interface NewsResult {
    link: string;
    title: string;
    snippet: string;
    date: string;
    published_at: string; // ISO 8601 format
    source: string;
}

/**
 * Try multiple selectors until one returns results
 * Using any for cheerio types to avoid version compatibility issues
 */
function trySelectors($: any, selectors: string[]): any {
    for (const selector of selectors) {
        const result = $(selector);
        if (result.length > 0) {
            return result;
        }
    }
    return $(""); // Return empty cheerio object
}

/**
 * Extract text using multiple selector strategies
 * Using any for cheerio types to avoid version compatibility issues
 */
function extractText($el: any, selectors: string[]): string {
    for (const selector of selectors) {
        const element = $el.find(selector);
        if (element.length > 0) {
            // Get text from the first matching element only to avoid concatenation of multiple matches
            // Also replace newlines and multiple spaces
            return element.first().text().replace(/\s+/g, " ").trim();
        }
    }
    return "";
}

/**
 * Random delay to avoid detection
 */
function randomDelay(min: number = 2000, max: number = 6000): Promise<void> {
    const delay = Math.random() * (max - min) + min;
    return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Sleep for a given duration
 */
function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Make HTTP request with manual retry logic for rate limiting
 */
async function makeRequestWithRetry(url: string, maxRetries: number = 5): Promise<string> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            await randomDelay();

            const response = await fetch(url, {
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " + "AppleWebKit/537.36 (KHTML, like Gecko) " + "Chrome/101.0.4951.54 Safari/537.36",
                },
            });

            if (response.status === 429) {
                const waitTime = Math.min(4000 * Math.pow(2, attempt - 1), 60000);
                console.log(`🔄 Attempt ${attempt}/${maxRetries} - Rate limited. Waiting ${waitTime}ms...`);
                await sleep(waitTime);
                continue;
            }

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.text();
        } catch (error) {
            lastError = error as Error;
            if (attempt < maxRetries) {
                const waitTime = Math.min(4000 * Math.pow(2, attempt - 1), 60000);
                console.log(`🔄 Attempt ${attempt}/${maxRetries} failed. Waiting ${waitTime}ms...`);
                await sleep(waitTime);
            }
        }
    }

    throw lastError || new Error("Failed after max retries");
}

/**
 * Convert date from YYYY-MM-DD to MM/DD/YYYY format for Google News
 */
function formatDateForGoogle(dateStr: string): string {
    const [year, month, day] = dateStr.split("-");
    return `${month}/${day}/${year}`;
}

/**
 * Clean Google redirect link to get the actual URL
 */
function cleanGoogleLink(link: string): string {
    if (!link) return "";
    // Handle relative paths from Google
    if (link.startsWith("/")) {
        if (link.startsWith("/url?")) {
            try {
                const urlObj = new URL("https://www.google.com" + link);
                const actualUrl = urlObj.searchParams.get("url") || urlObj.searchParams.get("q");
                if (actualUrl) return actualUrl;
            } catch (e) {
                // ignore error
            }
        }
        return "https://www.google.com" + link;
    }
    return link;
}

/**
 * Remove date from the end of the snippet
 */
function cleanSnippet(snippet: string, date: string): string {
    if (!snippet) return "";
    let cleaned = snippet;

    // Remove the specific date string if it exists at the end
    if (date && cleaned.endsWith(date)) {
        cleaned = cleaned.substring(0, cleaned.length - date.length).trim();
    }

    // Also try to remove common relative date patterns if they appear at the end
    // e.g. "1 day ago", "2 hours ago", "3 weeks ago"
    // Regex matches "... 1 day ago" or just "1 day ago" at the end
    cleaned = cleaned.replace(/(\.\.\.)?\s*\d+\s+(day|hour|week|month|year)s?\s+ago$/, "$1");

    return cleaned.trim();
}

/**
 * Parse relative date string to ISO format
 * e.g. "3 hours ago" -> "2023-10-27T10:00:00.000Z"
 */
function parseRelativeDate(dateStr: string): string {
    if (!dateStr) return new Date().toISOString();

    const now = new Date();
    const cleanStr = dateStr.toLowerCase().trim();

    try {
        // Handle "just now" or similar
        if (cleanStr.includes("now") || cleanStr.includes("ago") === false) {
            // If it doesn't contain "ago" and isn't a known relative pattern,
            // it might be an absolute date like "Nov 28, 2025" or "2025-11-28"
            // Try to parse it directly
            const directDate = new Date(dateStr);
            if (!isNaN(directDate.getTime())) {
                return directDate.toISOString();
            }
            // Fallback for "just now" or unknown formats
            return now.toISOString();
        }

        // Extract number and unit
        const match = cleanStr.match(/(\d+)\s+(minute|hour|day|week|month|year)s?/);
        if (!match) return now.toISOString();

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case "minute":
                now.setMinutes(now.getMinutes() - value);
                break;
            case "hour":
                now.setHours(now.getHours() - value);
                break;
            case "day":
                now.setDate(now.getDate() - value);
                break;
            case "week":
                now.setDate(now.getDate() - value * 7);
                break;
            case "month":
                now.setMonth(now.getMonth() - value);
                break;
            case "year":
                now.setFullYear(now.getFullYear() - value);
                break;
        }

        return now.toISOString();
    } catch (e) {
        return new Date().toISOString();
    }
}

/**
 * Fetch news from Google News RSS Feed (fallback method)
 */
export async function getNewsFromRSS(query: string, startDate: string, endDate: string): Promise<NewsResult[]> {
    console.log(`📡 Trying RSS Feed fallback for "${query}"`);

    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;

    try {
        const parser = new Parser();
        const feed = await parser.parseURL(rssUrl);

        const newsResults: NewsResult[] = [];
        const startDateTime = new Date(startDate).getTime();
        const endDateTime = new Date(endDate).getTime();

        for (const item of feed.items) {
            const pubDate = item.pubDate ? new Date(item.pubDate).getTime() : 0;

            // Filter by date range
            // Note: RSS feed might return recent news, so we filter to match requested range if possible
            // But if range is in the past, RSS might not have it. We still return what we find if it overlaps.
            if (pubDate >= startDateTime && pubDate <= endDateTime + 86400000) {
                // Add 1 day buffer
                newsResults.push({
                    link: item.link || "",
                    title: item.title || "",
                    snippet: item.contentSnippet || item.content || "",
                    date: item.pubDate || "", // Keep original date string
                    published_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
                    source: item.creator || "Google News",
                });
            }
        }

        console.log(`✅ RSS Feed returned ${newsResults.length} results`);
        return newsResults;
    } catch (error) {
        console.error(`❌ RSS Feed failed:`, error);
        return [];
    }
}

/**
 * Scrape Google News search results using HTML parsing with multiple selector fallbacks
 */
export async function getNewsFromHTML(query: string, startDate: string, endDate: string): Promise<NewsResult[]> {
    const formattedStartDate = formatDateForGoogle(startDate);
    const formattedEndDate = formatDateForGoogle(endDate);

    // Check if endDate is today (in UTC, which is what we use for date strings usually)
    // If it is today, we omit cd_max to ensure we get the latest news "until now"
    const todayStr = new Date().toISOString().split("T")[0];
    const isToday = endDate === todayStr;

    const newsResults: NewsResult[] = [];
    let page = 0;

    const maxPages = await getConfigValue<number>("GOOGLE_NEWS_MAX_PAGES");
    while (page < maxPages) {
        const offset = page * 10;

        let tbsParams = `cdr:1,cd_min:${formattedStartDate}`;
        if (!isToday) {
            tbsParams += `,cd_max:${formattedEndDate}`;
        }

        const url = `https://www.google.com/search?q=${encodeURIComponent(query)}` + `&tbs=${tbsParams}` + `&tbm=nws&start=${offset}`;
        console.log("url", url);

        try {
            const html = await makeRequestWithRetry(url);
            const $ = cheerio.load(html);

            // Try multiple container selectors
            const resultsOnPage = trySelectors($, SELECTORS.container);

            console.log(`🎯 Found ${resultsOnPage.length} results on page ${page + 1}`);

            if (resultsOnPage.length === 0) {
                console.log(`📰 No more results found on page ${page}`);
                break;
            }

            resultsOnPage.each((_: any, el: any) => {
                try {
                    const $el = $(el);
                    const link = $el.find("a").attr("href");
                    const title = extractText($el, SELECTORS.title);
                    const snippet = extractText($el, SELECTORS.snippet);
                    const date = extractText($el, SELECTORS.date);
                    const source = extractText($el, SELECTORS.source);

                    if (link && title) {
                        const cleanLink = cleanGoogleLink(link);
                        const cleanDate = date || "";
                        const cleanSnip = cleanSnippet(snippet || "", cleanDate);
                        const publishedAt = parseRelativeDate(cleanDate);

                        newsResults.push({
                            link: cleanLink,
                            title,
                            snippet: cleanSnip,
                            date: cleanDate,
                            published_at: publishedAt,
                            source: source || "",
                        });
                    }
                } catch (error) {
                    console.warn(`⚠️ Error processing result:`, error);
                }
            });

            console.log(`📰 Total: ${newsResults.length} articles`);

            // Check for "Next" link
            const nextLink = trySelectors($, SELECTORS.next);
            if (nextLink.length === 0) {
                console.log(`📰 No "Next" link found on page ${page + 1}`);
                break;
            }

            page++;

            if (page >= maxPages) {
                console.log(`📰 Reached maximum pages limit (${maxPages})`);
                break;
            }
        } catch (error) {
            console.error(`❌ HTML scraping failed:`, error);
            break;
        }
    }

    return newsResults;
}

/**
 * Common function to fetch, cache, and format news
 */
async function fetchNewsCommon(query: string, startDate: string, endDate: string, cacheKey: string, limit?: number): Promise<string> {
    // Check cache
    const cached = await globalCache.get(cacheKey);
    if (cached) {
        console.log(`💾 Cache hit for "${query}"`);
        return cached as string;
    }

    console.log(`📰 Fetching Google News for "${query}" from ${startDate} to ${endDate}`);

    // Strategy 1: Try HTML scraping with multiple selectors
    let newsResults = await getNewsFromHTML(query, startDate, endDate);

    // Strategy 2: Fallback to RSS if HTML scraping fails
    if (newsResults.length === 0) {
        console.log(`🔄 HTML scraping returned no results, trying RSS feed...`);
        newsResults = await getNewsFromRSS(query, startDate, endDate);
    }

    // Limit results if requested
    if (limit && newsResults.length > limit) {
        newsResults = newsResults.slice(0, limit);
    }

    console.log(`📊 Final result: ${newsResults.length} news articles`);

    // Return JSON string
    const result = JSON.stringify(newsResults, null, 2);

    // Cache the result
    globalCache.set(cacheKey, result);

    return result;
}

/**
 * Get company-specific news
 * @param ticker Company ticker symbol
 * @param startDate Start date in YYYY-MM-DD format
 * @param endDate End date in YYYY-MM-DD format
 * @param market Market context (optional)
 * @returns JSON string of news items
 */
export async function getNews(ticker: string, startDate: string, endDate: string, market?: MarketContext): Promise<string> {
    const cacheKey = `google:news:${ticker}:${startDate}:${endDate}`;
    return fetchNewsCommon(ticker, startDate, endDate, cacheKey);
}

/**
 * Get global/macroeconomic news
 * @param currDate Current date in YYYY-MM-DD format
 * @param lookBackDays Number of days to look back (default: 7)
 * @param limit Maximum number of news items to retrieve (default: 5)
 * @param market Market context (optional)
 * @returns JSON string of news items
 */
export async function getGlobalNews(currDate: string, lookBackDays: number = 7, limit: number = 5, market?: MarketContext): Promise<string> {
    // Use a general query for global news
    const query = "Stock Market Economy";
    const cacheKey = `google:global_news:${currDate}:${lookBackDays}:${limit}`;

    // Calculate start date
    const endDate = new Date(currDate);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - lookBackDays);

    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = currDate;

    return fetchNewsCommon(query, startDateStr, endDateStr, cacheKey, limit);
}
