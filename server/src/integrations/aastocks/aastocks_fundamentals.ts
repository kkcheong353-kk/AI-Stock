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
 * Phase 2 功能 (2025-12-04 新增):
 * - getFinancialRatios(): 提取財務比率
 * - getDividendHistory(): 提取派息紀錄
 * - getEarningsSummary(): 提取盈利摘要
 * - getCompanyOverview(): 提取公司概括
 * - getShareBuyback(): 提取股份回購記錄
 *
 * 技術細節:
 * - 使用 Playwright headless browser 處理客戶端渲染
 * - 通過 page.evaluate() 在瀏覽器環境中提取數據
 * - 支援快取機制 (globalCache) 減少重複請求
 * - 等待時間: 2 秒 (waitForTimeout) 確保動態內容載入
 */

import { globalCache } from "../common/cache";
import { browserManager } from "../common/browser_utils";
import { AAStocksCompanyInfo, AAStocksKeyMetrics, AAStocksFinancialStatement, AAStocksFinancialItem, AAStocksFundamentals } from "./types";

/** AAStocks 首頁,用於設置 Referer header */
const AASTOCKS_REFERER = "https://www.aastocks.com/tc/default.aspx";

/**
 * 獲取綜合基本面數據 (包含公司資料、概括、關鍵指標)
 */
export async function getFundamentals(ticker: string): Promise<AAStocksFundamentals> {
    // 序列執行以減少記憶體使用 (每次只啟動 1 個 Playwright 實例)
    // 如果未來成本允許,可以改回並行執行以提升速度

    // 並行版本 (需要更多記憶體,但速度快 3 倍):
    // const [companyInfo, companyOverview, keyMetrics] = await Promise.all([
    //     getCompanyInfo(ticker),
    //     getCompanyOverview(ticker),
    //     getKeyMetrics(ticker)
    // ]);

    // 序列版本 (記憶體友善):
    const companyInfo = await getCompanyInfo(ticker);
    const companyOverview = await getCompanyOverview(ticker);
    const keyMetrics = await getKeyMetrics(ticker);

    return {
        companyInfo,
        companyOverview,
        keyMetrics,
    };
}

/**
 * 獲取公司基本資料
 */
export async function getCompanyInfo(ticker: string): Promise<AAStocksCompanyInfo> {
    const cacheKey = `aastocks:company_info:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    // Correct URL per user request: /company-information
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/company-information?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Company Info for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded to avoid timeouts on ads/tracking scripts
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });

            // Wait for data table content
            try {
                await page.waitForSelector("td", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for company info table for ${formattedTicker}`);
            }

            return await page.evaluate(() => {
                const result: Record<string, string> = {};

                // Allowed keys based on user requirements (from image)
                const allowedKeys = [
                    "主要股東",
                    "公司董事",
                    "相關上市公司",
                    "公司秘書",
                    "往來銀行",
                    "律師",
                    "核數師",
                    "註冊辦事處",
                    "股份過戶登記處",
                    "股份過戶登記處電話",
                    "公司網址",
                    "電郵地址",
                    "電話號碼",
                    "傳真號碼",
                ];

                const rows = document.querySelectorAll("tr");
                rows.forEach((row) => {
                    const cells = row.querySelectorAll("td");
                    if (cells.length >= 2) {
                        for (let j = 0; j < cells.length; j += 2) {
                            if (j + 1 < cells.length) {
                                let key = cells[j].textContent?.trim() || "";
                                let value = (cells[j + 1] as HTMLElement).innerText?.trim() || cells[j + 1].textContent?.trim() || "";

                                key = key.replace(/[:：]/g, "").trim();

                                if (key && value && allowedKeys.includes(key)) {
                                    result[key] = value;
                                }
                            }
                        }
                    }
                });
                return result;
            });
        },
        { referer: AASTOCKS_REFERER }
    );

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
    // Correct URL per user request: /basic-information
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/basic-information?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Key Metrics for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });

            // Wait for data table content
            try {
                await page.waitForSelector("td", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for key metrics table for ${formattedTicker}`);
            }

            return await page.evaluate(() => {
                const result: Record<string, string> = {};

                // Allowed keys based on user requirements (from images)
                const allowedKeys = [
                    // Basic Information
                    "公司名稱",
                    "財政年度起始日",
                    "財政年度截止日",
                    "上市日期",
                    "交易貨幣",
                    "報告貨幣",
                    "面值幣種",
                    "股票面值",
                    "法定股本(股)",
                    "已發行股本(股)",
                    "已發行股本-H股(股)",
                    "買賣單位",
                    "每股淨資產值(港元)",
                    "每股盈利(港元)",
                    "市盈率(倍)",
                    "每股派息(港元)",
                    "周息率(%)",
                    "股價/每股淨資產值(倍)",
                    "指數成份股",
                    // Stock Price & Turnover
                    "1個月股價變動(%)",
                    "3個月股價變動(%)",
                    "1年股價變動(%)",
                    "1個月相對恆指變動(%)",
                    "3個月相對恆指變動(%)",
                    "52週相對恆指變動(%)",
                    "總市值",
                    "52週高價",
                    "52週低價",
                    "1個月平均成交股數(股)",
                    "3個月平均成交股數(股)",
                    "收盤價",
                    // Technical Indicators
                    "10天移動平均線",
                    "50天移動平均線",
                    "90天移動平均線",
                    "250天移動平均線",
                    "14天相對強弱指數",
                ];

                const rows = document.querySelectorAll("tr");
                rows.forEach((row) => {
                    const cells = row.querySelectorAll("td");
                    if (cells.length >= 2) {
                        for (let j = 0; j < cells.length; j += 2) {
                            if (j + 1 < cells.length) {
                                let key = cells[j].textContent?.trim() || "";
                                let value = cells[j + 1].textContent?.trim() || "";

                                key = key.replace(/[:：]/g, "").trim();
                                key = key.replace(/[①②③④⑤⑥⑦⑧⑨⑩]/g, "").trim();

                                if (key && value && allowedKeys.includes(key)) {
                                    result[key] = value;
                                }
                            }
                        }
                    }
                });
                return result;
            });
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 通用財務報表提取邏輯 (在瀏覽器中執行)
 * 改進版: 排除廣告和非數據表格
 */
function extractFinancialTable() {
    let periods: string[] = [];
    const items: { name: string; values: Record<string, string | number> }[] = [];
    let headerRow: HTMLTableRowElement | null = null;

    // Select only relevant tables if possible, or filter all trs
    const rows = Array.from(document.querySelectorAll("tr"));

    // 1. Find Header Row
    for (const row of rows) {
        // Skip rows that look like ads or scripts
        if (row.innerHTML.includes("OA_show") || row.innerHTML.includes("script")) continue;

        const cells = row.querySelectorAll("td");
        let isHeader = false;
        const tempPeriods: string[] = [];

        cells.forEach((cell) => {
            const text = cell.textContent?.trim() || "";
            // Stricter check: must look like a year/period (e.g. 2020/12)
            // And avoid picking up "Last Update" or similar single dates
            if (/\d{4}\/\d{2}/.test(text)) {
                tempPeriods.push(text);
            }
        });

        // We need at least 2 periods to consider it a valid financial table header
        // Or if it contains specific keywords like "截止日期"
        if (tempPeriods.length >= 2 || (tempPeriods.length > 0 && (row.textContent?.includes("截止日期") || row.textContent?.includes("年結日")))) {
            isHeader = true;
            headerRow = row;
            periods = tempPeriods;
            break;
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
        // Skip ad rows
        if (row.innerHTML.includes("OA_show") || row.innerHTML.includes("script")) continue;

        const cells = row.querySelectorAll("td");

        if (cells.length < periods.length + 1) continue;

        const name = cells[0].textContent?.trim() || "";
        if (!name || name === "截止日期" || name === "年結日" || name === "走勢") continue;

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
 * 派息紀錄提取邏輯
 */
function extractDividendHistoryTable() {
    const periods = ["年度/截至", "派息事項", "派息內容", "方式", "除淨日", "派息日"];
    const items: { name: string; values: Record<string, string | number> }[] = [];

    // Find the table with "公佈日期"
    const headers = Array.from(document.querySelectorAll("td")).filter((td) => td.textContent?.trim() === "公佈日期");
    if (headers.length === 0) return { periods: [], items: [] };

    const headerCell = headers[0];
    const headerRow = headerCell.closest("tr");
    const table = headerRow?.closest("table");

    if (!table) return { periods: [], items: [] };

    const rows = Array.from(table.querySelectorAll("tr"));
    // Skip header
    const dataRows = rows.slice(rows.indexOf(headerRow!) + 1);

    for (const row of dataRows) {
        const cells = row.querySelectorAll("td");
        if (cells.length < 8) continue;

        const name = cells[1].textContent?.trim() || ""; // Use Year/Period as name/identifier
        if (!name) continue;

        const values: Record<string, string | number> = {};
        values["年度/截至"] = cells[1].textContent?.trim() || "";
        values["派息事項"] = cells[2].textContent?.trim() || "";
        values["派息內容"] = cells[3].textContent?.trim() || "";
        values["方式"] = cells[4].textContent?.trim() || "";
        values["除淨日"] = cells[5].textContent?.trim() || "";
        values["派息日"] = cells[7].textContent?.trim() || "";

        items.push({ name, values });
    }

    return { periods, items };
}

/**
 * 盈利摘要提取邏輯
 */
function extractEarningsSummaryTable() {
    let periods: string[] = [];
    const items: { name: string; values: Record<string, string | number> }[] = [];

    // 1. Find Header Row (ref-2nd="date")
    const headerRow = document.querySelector("tr[ref-2nd='date']");
    if (!headerRow) {
        return { periods: [], items: [] };
    }

    const cells = headerRow.querySelectorAll("td");
    cells.forEach((cell) => {
        const text = cell.textContent?.trim() || "";
        // Extract dates like 2020/12
        if (/\d{4}\/\d{2}/.test(text)) {
            periods.push(text);
        }
    });

    if (periods.length === 0) return { periods: [], items: [] };

    // 2. Process Data Rows (ref-2nd="0")
    const dataRows = document.querySelectorAll("tr[ref-2nd='0']");

    dataRows.forEach((row) => {
        const cells = row.querySelectorAll("td");
        // Cell 0 is name, subsequent cells are values.
        // Note: The HTML shows the first cell has class "fieldWithoutBorder mcFont".
        // The values start from the 2nd cell (index 1).

        if (cells.length < periods.length + 1) return;

        const name = cells[0].textContent?.trim() || "";
        if (!name) return;

        const values: Record<string, string | number> = {};
        let hasValue = false;

        for (let j = 0; j < periods.length; j++) {
            const cellIndex = j + 1; // Values start at index 1
            if (cellIndex < cells.length) {
                const period = periods[j];
                let value = cells[cellIndex].textContent?.trim() || "";

                if (value === "-" || value === "" || value === "--") {
                    value = "0";
                }

                let isNegative = false;
                // Handle negative values in spans or parentheses
                if (value.includes("(") && value.includes(")")) {
                    isNegative = true;
                    value = value.replace(/\(|\)/g, "");
                } else if (cells[cellIndex].querySelector(".neg")) {
                    isNegative = true;
                }

                // Remove commas and non-numeric chars (except dot and minus)
                const numValue = parseFloat(value.replace(/,/g, ""));

                if (!isNaN(numValue)) {
                    values[period] = isNegative ? -Math.abs(numValue) : numValue;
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
    });

    return { periods, items };
}

/**
 * 股份回購提取邏輯
 */
function extractShareBuybackTable() {
    const periods = ["數量", "最高價", "最低價"];
    const items: { name: string; values: Record<string, string | number> }[] = [];

    // The headers we identified: 日期, 數量 (股), 最高價, 最低價
    // Find the table that contains these headers
    const tables = Array.from(document.querySelectorAll("table"));
    let targetTable: HTMLTableElement | null = null;

    for (const table of tables) {
        const text = table.textContent || "";
        if (text.includes("日期") && text.includes("數量") && (text.includes("最高價") || text.includes("最低價"))) {
            targetTable = table;
            break;
        }
    }

    if (!targetTable) {
        return { periods, items: [] };
    }

    const rows = Array.from(targetTable.querySelectorAll("tr"));
    // Skip header row(s)

    for (const row of rows) {
        const cells = row.querySelectorAll("td");
        if (cells.length < 4) continue;

        const date = cells[0].textContent?.trim() || "";
        // Check if it looks like a date
        if (!/\d{4}\/\d{2}\/\d{2}/.test(date)) continue;

        const quantityStr = cells[1].textContent?.trim() || "0";
        const priceHighStr = cells[2].textContent?.trim() || "0";
        const priceLowStr = cells[3].textContent?.trim() || "0";

        const quantity = parseFloat(quantityStr.replace(/,/g, ""));
        // Remove non-numeric characters (except dot) to handle currency prefixes like "加元 20.710"
        const priceHigh = parseFloat(priceHighStr.replace(/[^\d.]/g, ""));
        const priceLow = parseFloat(priceLowStr.replace(/[^\d.]/g, ""));

        if (!isNaN(quantity)) {
            items.push({
                name: date,
                values: {
                    數量: quantity,
                    最高價: isNaN(priceHigh) ? 0 : priceHigh,
                    最低價: isNaN(priceLow) ? 0 : priceLow,
                },
            });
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

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
            // Wait for table rows
            try {
                await page.waitForSelector("tr", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for income statement table for ${formattedTicker}`);
            }
            return await page.evaluate(extractFinancialTable);
        },
        { referer: AASTOCKS_REFERER }
    );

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

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
            // Wait for table rows
            try {
                await page.waitForSelector("tr", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for balance sheet table for ${formattedTicker}`);
            }
            return await page.evaluate(extractFinancialTable);
        },
        { referer: AASTOCKS_REFERER }
    );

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

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
            // Wait for table rows
            try {
                await page.waitForSelector("tr", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for cash flow table for ${formattedTicker}`);
            }
            return await page.evaluate(extractFinancialTable);
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取財務比率 (Phase 2)
 */
export async function getFinancialRatios(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:financial_ratios:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/financial-ratios?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Financial Ratios for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
            // Wait for table rows
            try {
                await page.waitForSelector("tr", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for financial ratios table for ${formattedTicker}`);
            }
            return await page.evaluate(extractFinancialTable);
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取派息紀錄 (Phase 2)
 */
export async function getDividendHistory(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:dividend_history:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/dividend-history?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Dividend History for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            // Changed to domcontentloaded
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
            // Wait for table rows
            try {
                await page.waitForSelector("tr", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for dividend history table for ${formattedTicker}`);
            }
            return await page.evaluate(extractDividendHistoryTable);
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取盈利摘要 (Phase 2)
 */
export async function getEarningsSummary(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:earnings_summary:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    // Correct URL: /earnings-summary?symbol=
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/earnings-summary?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Earnings Summary for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            await page.goto(url, { waitUntil: "domcontentloaded" });

            // Wait for the specific table structure
            try {
                await page.waitForSelector("tr[ref-2nd='date']", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for earnings summary table for ${formattedTicker}`);
            }

            return await page.evaluate(extractEarningsSummaryTable);
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 獲取公司概括 (Phase 2)
 */
export async function getCompanyOverview(ticker: string): Promise<AAStocksCompanyInfo> {
    const cacheKey = `aastocks:company_overview:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    // Correct URL: /company-profile?symbol=
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/company-profile?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Company Overview for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            await page.goto(url, { waitUntil: "domcontentloaded" });

            // Wait for the content to be visible
            try {
                await page.waitForSelector(".comm-panel", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for company profile content for ${formattedTicker}`);
            }

            return await page.evaluate(extractCompanyOverviewContent);
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}

/**
 * 公司概括提取邏輯
 */
function extractCompanyOverviewContent() {
    const result: Record<string, string> = {};
    const allowedKeys = ["集團主席", "發行股本(股)", "面值幣種", "股票面值", "行業分類", "公司業務"];

    const rows = Array.from(document.querySelectorAll("tr"));
    for (const row of rows) {
        const cells = row.querySelectorAll("td");
        if (cells.length >= 2) {
            let key = cells[0].textContent?.trim() || "";
            // Remove colons if present
            key = key.replace(/[:：]/g, "").trim();

            if (allowedKeys.includes(key)) {
                const value = cells[1].textContent?.trim() || "";
                result[key] = value;
            }
        }
    }
    return result;
}

/**
 * 獲取股份回購記錄 (Phase 2)
 */
export async function getShareBuyback(ticker: string): Promise<AAStocksFinancialStatement> {
    const cacheKey = `aastocks:share_buyback:${ticker}`;
    const cached = await globalCache.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const formattedTicker = ticker.padStart(5, "0");
    // Correct URL: /securities-buyback?symbol=
    const url = `https://www.aastocks.com/tc/stocks/analysis/company-fundamental/securities-buyback?symbol=${formattedTicker}`;

    console.log(`📊 Fetching Share Buyback for ${formattedTicker}`);

    const data = await browserManager.withPage(
        async (page) => {
            await page.goto(url, { waitUntil: "domcontentloaded" });

            // Wait for table
            try {
                await page.waitForSelector("table", { timeout: 10000 });
            } catch (e) {
                console.warn(`Timeout waiting for share buyback table for ${formattedTicker}`);
            }

            return await page.evaluate(extractShareBuybackTable);
        },
        { referer: AASTOCKS_REFERER }
    );

    globalCache.set(cacheKey, JSON.stringify(data));
    return data;
}
