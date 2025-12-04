import { browserManager } from "../src/integrations/common/browser_utils";
import * as fs from "fs";
import * as path from "path";

const AASTOCKS_REFERER = "https://www.aastocks.com/tc/default.aspx";
const LOG_FILE = path.join(__dirname, "debug_earnings_log.txt");

function log(message: string) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}\n`;
    console.log(message);
    fs.appendFileSync(LOG_FILE, logMessage, "utf8");
}

async function investigateEarningsSummary() {
    // Clear previous log
    if (fs.existsSync(LOG_FILE)) {
        fs.unlinkSync(LOG_FILE);
    }

    log("🕵️ Investigating Earnings Summary for 02628...");

    const urls = [
        // Test the query parameter format which is likely correct
        "https://www.aastocks.com/tc/stocks/analysis/company-fundamental/earnings-summary?symbol=02628",
        // Test the path format which we suspect is wrong (defaulting to 00001)
        "https://www.aastocks.com/tc/stocks/analysis/company-fundamental/earnings-summary/02628",
    ];

    for (const url of urls) {
        log(`\n--- Testing URL: ${url} ---`);
        await browserManager.withPage(
            async (page) => {
                try {
                    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
                    await page.waitForTimeout(2000);

                    // 1. Get Page Title
                    const title = await page.title();
                    log(`Page Title: ${title}`);

                    // 2. Extract 2024/12 Profit to compare
                    // China Life 2024/12 Profit should be around 113,725 (from user image)
                    // CK Hutchison (00001) would be different
                    const profitData = await page.evaluate(() => {
                        const rows = Array.from(document.querySelectorAll("tr[ref-2nd='0']"));
                        if (rows.length > 0) {
                            const cells = rows[0].querySelectorAll("td");
                            // Get the first few values
                            return Array.from(cells)
                                .slice(0, 6)
                                .map((c) => c.textContent?.trim());
                        }
                        return "No Data Rows";
                    });
                    log(`Profit Row Data: ${JSON.stringify(profitData)}`);
                } catch (e) {
                    log(`Error testing ${url}: ${e}`);
                }
            },
            { referer: AASTOCKS_REFERER }
        );
    }
}

investigateEarningsSummary().catch((err) => log(`Fatal Error: ${err}`));
