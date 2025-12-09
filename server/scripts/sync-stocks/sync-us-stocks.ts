// 使用 Node.js 內建的 fetch (Node 18+)
import { Stock } from "../../src/models/Stock";
import { SyncLogger } from "./utils/logger";
import { retryWithBackoff } from "./utils/retry";
import { SyncResult } from "./types";

const logger = new SyncLogger("US-Stocks");
const SEC_URL = "https://www.sec.gov/files/company_tickers.json";

interface SECCompany {
    cik_str: number;
    ticker: string;
    title: string;
}

export async function syncUSStocks(): Promise<SyncResult> {
    const startTime = Date.now();
    logger.info("開始同步美股資料...");

    try {
        // 1. 下載 SEC 資料
        logger.info("正在下載 SEC EDGAR 資料...");
        const response = await retryWithBackoff(() =>
            fetch(SEC_URL, {
                headers: {
                    "User-Agent": "TradingAgent/1.0 (trading-agent@example.com)",
                },
            })
        );

        if (!response.ok) {
            throw new Error(`SEC API 返回錯誤: ${response.status}`);
        }

        const data: Record<string, SECCompany> = await response.json();
        const companies = Object.values(data);

        logger.info(`成功下載 ${companies.length} 檔美股資料`);

        // 2. 批量儲存到資料庫
        let successCount = 0;
        let failedCount = 0;

        for (let i = 0; i < companies.length; i++) {
            const company = companies[i];

            try {
                await Stock.findOneAndUpdate(
                    { symbol: company.ticker, market: "US" },
                    {
                        name: company.title,
                        market: "US",
                        exchange: "UNKNOWN", // SEC 不提供交易所資訊
                        type: "stock",
                        currency: "USD",
                        dataSource: "sec_edgar",
                        metadata: {
                            cik: company.cik_str.toString(),
                        },
                        isActive: true,
                        lastSyncedAt: new Date(),
                        syncStatus: "success",
                    },
                    { upsert: true, setDefaultsOnInsert: true }
                );

                successCount++;

                // 每 1000 筆顯示進度
                if ((i + 1) % 1000 === 0) {
                    logger.progress(i + 1, companies.length);
                }
            } catch (error) {
                logger.warn(`儲存失敗: ${company.ticker}`, error);
                failedCount++;
            }
        }

        const duration = Date.now() - startTime;
        logger.success(`美股同步完成! 成功: ${successCount}, 失敗: ${failedCount}, 耗時: ${(duration / 1000).toFixed(2)}s`);

        return {
            success: true,
            market: "US",
            source: "sec_edgar",
            totalProcessed: companies.length,
            successCount,
            failedCount,
            duration,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error("美股同步失敗", error);

        return {
            success: false,
            market: "US",
            source: "sec_edgar",
            totalProcessed: 0,
            successCount: 0,
            failedCount: 0,
            duration,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
