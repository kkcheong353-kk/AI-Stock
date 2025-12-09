// 使用 Node.js 內建的 fetch (Node 18+)
import { Stock } from "../../src/models/Stock";
import { SyncLogger } from "./utils/logger";
import { retryWithBackoff } from "./utils/retry";
import { SyncResult } from "./types";

const logger = new SyncLogger("CN-Stocks");

interface SinaStock {
    symbol: string;
    code: string;
    name: string;
    trade: string;
    mktcap: string;
    per: string;
    pb: string;
    [key: string]: any;
}

interface MarketNode {
    node: string;
    exchange: string;
    name: string;
}

const MARKETS: MarketNode[] = [
    { node: "sh_a", exchange: "SSE", name: "上海主板" },
    { node: "sz_a", exchange: "SZSE", name: "深圳主板" },
    { node: "cyb", exchange: "SZSE", name: "创业板" },
    { node: "kcb", exchange: "SSE", name: "科创板" },
];

async function fetchMarketStocks(market: MarketNode): Promise<SinaStock[]> {
    const allStocks: SinaStock[] = [];
    let page = 1;
    const pageSize = 500;

    logger.info(`開始抓取 ${market.name} 資料...`);

    while (true) {
        const url = `http://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData?page=${page}&num=${pageSize}&sort=symbol&asc=1&node=${market.node}&symbol=&_s_r_a=init`;

        try {
            const response = await retryWithBackoff(() => fetch(url));
            const text = await response.text();

            // 新浪 API 返回的是 JSON 字串,需要解析
            if (!text || text.trim() === "" || text === "null") {
                logger.info(`${market.name} 第 ${page} 頁無資料,抓取完成`);
                break;
            }

            const stocks: SinaStock[] = JSON.parse(text);

            if (!stocks || stocks.length === 0) {
                break;
            }

            allStocks.push(...stocks);
            logger.info(`${market.name} 第 ${page} 頁: ${stocks.length} 檔股票`);

            page++;

            // 避免請求過快,稍微延遲
            await new Promise((resolve) => setTimeout(resolve, 200));
        } catch (error) {
            logger.error(`抓取 ${market.name} 第 ${page} 頁失敗`, error);
            break;
        }
    }

    logger.success(`${market.name} 共抓取 ${allStocks.length} 檔股票`);
    return allStocks;
}

export async function syncCNStocks(): Promise<SyncResult> {
    const startTime = Date.now();
    logger.info("開始同步 A 股資料...");

    let totalProcessed = 0;
    let successCount = 0;
    let failedCount = 0;

    try {
        // 逐個市場抓取
        for (const market of MARKETS) {
            const stocks = await fetchMarketStocks(market);

            for (const stock of stocks) {
                try {
                    await Stock.findOneAndUpdate(
                        { symbol: stock.code, market: "CN" },
                        {
                            name: stock.name,
                            market: "CN",
                            exchange: market.exchange,
                            type: "stock",
                            currency: "CNY",
                            dataSource: "sina_finance",
                            metadata: {
                                marketCap: stock.mktcap ? parseFloat(stock.mktcap) : undefined,
                                pe: stock.per ? parseFloat(stock.per) : undefined,
                                pb: stock.pb ? parseFloat(stock.pb) : undefined,
                            },
                            isActive: true,
                            lastSyncedAt: new Date(),
                            syncStatus: "success",
                        },
                        { upsert: true, setDefaultsOnInsert: true }
                    );

                    successCount++;
                    totalProcessed++;
                } catch (error) {
                    logger.warn(`儲存失敗: ${stock.code} - ${stock.name}`, error);
                    failedCount++;
                    totalProcessed++;
                }
            }
        }

        const duration = Date.now() - startTime;
        logger.success(`A 股同步完成! 成功: ${successCount}, 失敗: ${failedCount}, 耗時: ${(duration / 1000).toFixed(2)}s`);

        return {
            success: true,
            market: "CN",
            source: "sina_finance",
            totalProcessed,
            successCount,
            failedCount,
            duration,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error("A 股同步失敗", error);

        return {
            success: false,
            market: "CN",
            source: "sina_finance",
            totalProcessed,
            successCount,
            failedCount,
            duration,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
