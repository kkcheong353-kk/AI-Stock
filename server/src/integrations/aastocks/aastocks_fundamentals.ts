/**
 * AAStocks 財報數據爬蟲模組
 *
 * 版本資訊:
 * - 實作日期: 2025年12月4日
 * - 目標網站: AAStocks (https://www.aastocks.com)
 * - 網站版本: 2025年12月版本
 * - 使用工具: Playwright (Chromium)
 *
 * 注意事項:
 * ⚠️ 此模組基於 AAStocks 2025年12月的網頁結構實作
 * ⚠️ 如果 AAStocks 網站改版,可能需要更新選擇器和提取邏輯
 * ⚠️ AAStocks 要求 Referer header 才能正確顯示數據 (AASTOCKS_REFERER)
 *
 * 功能說明:
 * - getCompanyInfo(): 提取公司基本資料 (董事長、股本、市值等)
 * - getKeyMetrics(): 提取關鍵財務指標
 * - getIncomeStatement(): 提取損益表 (多年度數據)
 * - getBalanceSheet(): 提取資產負債表 (多年度數據)
 * - getCashflow(): 提取現金流量表 (多年度數據)
 *
 * 技術細節:
 * - 使用 Playwright headless browser 處理客戶端渲染
 * - 通過 page.evaluate() 在瀏覽器環境中提取數據
 * - 支援快取機制 (globalCache) 減少重複請求
 * - 等待時間: 2 秒 (waitForTimeout) 確保動態內容載入
 */

import { globalCache } from "../common/cache";
import { browserManager } from "../common/browser_utils";
import { AAStocksCompanyInfo, AAStocksKeyMetrics, AAStocksFinancialStatement, AAStocksFinancialItem } from "./types";

/** AAStocks 首頁,用於設置 Referer header */
const AASTOCKS_REFERER = "https://www.aastocks.com/tc/default.aspx";

/**
 * Helper to fetch data using Playwright
 * @param url Target URL
 * @param extractFn Function to extract data from the page
 */
async function fetchDataWithPlaywright<T>(url: string, extractFn: () => T): Promise<T> {
    const page = await browserManager.getNewPage({ referer: AASTOCKS_REFERER });
    try {
        console.log(`🌐 Navigating to ${url}`);
        await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });

        // Wait for dynamic content to load
        await page.waitForTimeout(2000);

        const data = await page.evaluate(extractFn);
        return data;
    } catch (error) {
        console.error(`❌ Error fetching ${url}:`, error);
        throw error;
    } finally {
        await page.close();
    }
}

/**
 * 獲取公司基本資料
 */
export async function getCompanyInfo(ticker: string): Promise<AAStocksCompanyInfo> {
    const cacheKey = `aastocks:company_info:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/company-profile?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Company Info for ${formattedTicker}`);

    const data = await fetchDataWithPlaywright(url, () => {
        const result: Record<string, string> = {};
        const rows = document.querySelectorAll("tr");
        rows.forEach((row) => {
            const cells = row.querySelectorAll("td");
            if (cells.length >= 2) {
                for (let j = 0; j < cells.length; j += 2) {
                    if (j + 1 < cells.length) {
                        let key = cells[j].textContent?.trim() || "";
                        let value = cells[j + 1].textContent?.trim() || "";

                        // Clean up key (remove colons)
                        key = key.replace(/[:：]/g, "").trim();

                        if (key && value) {
                            result[key] = value;
                        }
                    }
                }
            }
        });
        return result;
    });

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取關鍵財務指標 (基本數據)
 */
export async function getKeyMetrics(ticker: string): Promise<AAStocksKeyMetrics> {
    const cacheKey = `aastocks:key_metrics:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/basic-data?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Key Metrics for ${formattedTicker}`);

    const data = await fetchDataWithPlaywright(url, () => {
        const result: Record<string, string> = {};
        const rows = document.querySelectorAll("tr");
        rows.forEach((row) => {
            const cells = row.querySelectorAll("td");
            if (cells.length >= 2) {
                for (let j = 0; j < cells.length; j += 2) {
                    if (j + 1 < cells.length) {
                        let key = cells[j].textContent?.trim() || "";
                        let value = cells[j + 1].textContent?.trim() || "";

                        key = key.replace(/[:：]/g, "").trim();

                        if (key && value) {
                            result[key] = value;
                        }
                    }
                }
            }
        });
        return result;
    });

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 通用財務報表提取邏輯 (在瀏覽器中執行)
 */
function extractFinancialTable() {
    let periods: string[] = [];
    const items: { name: string; values: Record<string, string | number> }[] = [];
    let headerRow: HTMLTableRowElement | null = null;

    const rows = Array.from(document.querySelectorAll("tr"));

    // 1. Find Header Row
    for (const row of rows) {
        const cells = row.querySelectorAll("td");
        let isHeader = false;
        const tempPeriods: string[] = [];

        cells.forEach((cell) => {
            const text = cell.textContent?.trim() || "";
            // Check for year format (contains 20xx)
            if (/\d{4}/.test(text) && (text.includes("/") || text.length === 4)) {
                isHeader = true;
                tempPeriods.push(text);
            }
        });

        if (isHeader && tempPeriods.length > 0) {
            headerRow = row;
            periods = tempPeriods;
            break;
        }
    }

    // Fallback search for header
    if (!headerRow) {
        for (const row of rows) {
            if (row.textContent?.includes("截止日期") || row.textContent?.includes("年結日")) {
                const cells = row.querySelectorAll("td");
                const tempPeriods: string[] = [];
                cells.forEach((cell) => {
                    const text = cell.textContent?.trim() || "";
                    if (/\d{4}/.test(text)) {
                        tempPeriods.push(text);
                    }
                });
                if (tempPeriods.length > 0) {
                    headerRow = row;
                    periods = tempPeriods;
                    break;
                }
            }
        }
    }

    if (!headerRow || periods.length === 0) {
        return { periods: [], items: [] };
    }

    // 2. Process Data Rows
    const parentTable = headerRow.closest("table");
    const rowsToProcess = parentTable ? Array.from(parentTable.querySelectorAll("tr")) : [];

    let startIndex = rowsToProcess.indexOf(headerRow);
    if (startIndex === -1) startIndex = 0;

    for (let i = startIndex + 1; i < rowsToProcess.length; i++) {
        const row = rowsToProcess[i];
        const cells = row.querySelectorAll("td");

        if (cells.length < periods.length + 1) continue;

        const name = cells[0].textContent?.trim() || "";
        if (!name || name === "截止日期" || name === "年結日") continue;

        const values: Record<string, string | number> = {};
        let hasValue = false;

        for (let j = 0; j < periods.length; j++) {
            const cellIndex = j + 1;
            if (cellIndex < cells.length) {
                const period = periods[j];
                let value = cells[cellIndex].textContent?.trim() || "";

                if (value === "-" || value === "") {
                    value = "0";
                }

                let isNegative = false;
                if (value.startsWith("(") && value.endsWith(")")) {
                    isNegative = true;
                    value = value.substring(1, value.length - 1);
                }

                const numValue = parseFloat(value.replace(/,/g, ""));
                if (!isNaN(numValue)) {
                    values[period] = isNegative ? -numValue : numValue;
                    hasValue = true;
                } else {
                    values[period] = value;
                    if (value) hasValue = true;
                }
            }
        }

        if (hasValue) {
            items.push({ name, values });
        }
    }

    return { periods, items };
}

/**
 * 獲取損益表
 */
export async function getIncomeStatement(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:income_statement:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/profit-loss?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Income Statement for ${formattedTicker}`);

    const data = await fetchDataWithPlaywright(url, extractFinancialTable);

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取資產負債表
 */
export async function getBalanceSheet(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:balance_sheet:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/balance-sheet?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Balance Sheet for ${formattedTicker}`);

    const data = await fetchDataWithPlaywright(url, extractFinancialTable);

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取現金流量表
 */
export async function getCashflow(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:cash_flow:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/cash-flow?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Cash Flow for ${formattedTicker}`);

    const data = await fetchDataWithPlaywright(url, extractFinancialTable);

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}
