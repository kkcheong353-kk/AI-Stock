import { chromium, Browser, Page } from "playwright";

interface PageOptions {
    referer?: string;
}

class BrowserManager {
    private static instance: BrowserManager;
    private browser: Browser | null = null;

    private constructor() {}

    public static getInstance(): BrowserManager {
        if (!BrowserManager.instance) {
            BrowserManager.instance = new BrowserManager();
        }
        return BrowserManager.instance;
    }

    public async getBrowser(): Promise<Browser> {
        if (!this.browser || !this.browser.isConnected()) {
            console.log("🚀 Launching new Playwright browser instance...");
            this.browser = await chromium.launch({
                headless: true,
                args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
            });
        }
        return this.browser;
    }

    public async closeBrowser(): Promise<void> {
        if (this.browser) {
            console.log("🛑 Closing Playwright browser instance...");
            await this.browser.close();
            this.browser = null;
        }
    }

    /**
     * 創建新頁面,可選擇性設定 Referer
     * @param options.referer - 可選的 HTTP Referer header
     */
    public async getNewPage(options?: PageOptions): Promise<Page> {
        const browser = await this.getBrowser();

        const contextOptions: any = {
            userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        };

        // 如果有提供 referer,則設置為 extra HTTP header
        if (options?.referer) {
            contextOptions.extraHTTPHeaders = {
                Referer: options.referer,
                "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
            };
        }

        const context = await browser.newContext(contextOptions);
        const page = await context.newPage();
        return page;
    }

    /**
     * 使用頁面執行操作並自動關閉
     */
    public async withPage<T>(action: (page: Page) => Promise<T>, options?: PageOptions): Promise<T> {
        const page = await this.getNewPage(options);
        try {
            return await action(page);
        } finally {
            await page.close();
        }
    }
}

export const browserManager = BrowserManager.getInstance();
