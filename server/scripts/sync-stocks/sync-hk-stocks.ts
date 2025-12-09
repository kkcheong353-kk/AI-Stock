// 使用 Node.js 內建的 fetch (Node 18+)
import * as XLSX from "xlsx";
import { Stock } from "../../src/models/Stock";
import { SyncLogger } from "./utils/logger";
import { retryWithBackoff } from "./utils/retry";
import { SyncResult } from "./types";

const logger = new SyncLogger("HK-Stocks");
const HKEX_URL = "https://www.hkex.com.hk/eng/services/trading/securities/securitieslists/ListOfSecurities.xlsx";

export async function syncHKStocks(): Promise<SyncResult> {
    const startTime = Date.now();
    logger.info("開始同步港股資料...");

    try {
        // 1. 下載 Excel 檔案
        logger.info("正在下載 HKEX Excel 檔案...");
        const response = await retryWithBackoff(() => fetch(HKEX_URL));

        if (!response.ok) {
            throw new Error(`HKEX 返回錯誤: ${response.status}`);
        }

        const buffer = await response.arrayBuffer();
        logger.info("Excel 檔案下載完成,開始解析...");

        // 2. 解析 Excel
        // HKEX Excel 的 !ref 可能不準確,需要手動掃描儲存格找到實際範圍
        const workbook = XLSX.read(buffer, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // 取得 Excel 定義的範圍
        const definedRange = XLSX.utils.decode_range(worksheet["!ref"] || "A1");
        logger.info(`Excel 定義的範圍: ${worksheet["!ref"]} (行數: ${definedRange.e.r + 1})`);

        // 手動掃描儲存格找到實際的資料範圍
        let actualMaxRow = definedRange.e.r;
        let actualMaxCol = definedRange.e.c;

        logger.info("正在掃描實際資料範圍...");
        for (let row = 0; row < 20000; row++) {
            for (let col = 0; col < 20; col++) {
                const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
                const cell = worksheet[cellRef];
                if (cell && cell.v && cell.v.toString().trim()) {
                    actualMaxRow = Math.max(actualMaxRow, row);
                    actualMaxCol = Math.max(actualMaxCol, col);
                }
            }

            // 如果超過定義範圍 10 行後沒有資料,提前停止
            if (row > definedRange.e.r + 10) {
                let hasData = false;
                for (let col = 0; col < 20; col++) {
                    const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
                    const cell = worksheet[cellRef];
                    if (cell && cell.v && cell.v.toString().trim()) {
                        hasData = true;
                        break;
                    }
                }
                if (!hasData) break;
            }
        }

        logger.info(`實際資料範圍: 行數 ${actualMaxRow + 1}, 欄數 ${actualMaxCol + 1}`);

        // 使用實際範圍讀取資料
        const rawData: any[] = XLSX.utils.sheet_to_json(worksheet, {
            header: 1,
            defval: "",
            range: { s: { c: 0, r: 0 }, e: { c: actualMaxCol, r: actualMaxRow } },
        });

        logger.info(`成功讀取 ${rawData.length} 行原始資料`);

        // 找到 "Stock Code" 標題所在的行
        let headerRowIndex = -1;
        for (let i = 0; i < Math.min(20, rawData.length); i++) {
            const row = rawData[i];
            if (row && row[0] === "Stock Code") {
                headerRowIndex = i;
                logger.info(`找到標題行: 第 ${i + 1} 行`);
                break;
            }
        }

        if (headerRowIndex === -1) {
            throw new Error("找不到 Excel 標題行 (Stock Code)");
        }

        // 手動解析資料:使用標題行作為欄位名稱,從下一行開始讀取資料
        const headers = rawData[headerRowIndex];
        const data: any[] = [];

        for (let i = headerRowIndex + 1; i < rawData.length; i++) {
            const row = rawData[i];
            if (!row || row.length === 0 || !row[0]) continue; // 跳過空行

            const obj: any = {};
            headers.forEach((header: string, index: number) => {
                if (header) {
                    obj[header] = row[index] || "";
                }
            });
            data.push(obj);
        }

        logger.info(`成功解析 ${data.length} 筆港股資料`);

        // 3. 儲存到資料庫
        let successCount = 0;
        let failedCount = 0;

        // 先輸出第一筆資料的欄位名稱,用於調試
        if (data.length > 0) {
            logger.info(`Excel 欄位名稱: ${Object.keys(data[0]).join(", ")}`);
        }

        for (let i = 0; i < data.length; i++) {
            const row = data[i];

            try {
                // Excel 欄位名稱可能不同,嘗試多種可能的欄位名稱
                // 港交所 Excel 可能使用: Stock Code, Code, 股份代號, 或索引如 __EMPTY, __EMPTY_1 等
                const stockCode = row["Stock Code"] || row["Code"] || row["股份代號"] || row["__EMPTY"] || row["__EMPTY_1"] || Object.values(row)[0]; // 如果都沒有,使用第一個值

                const stockName = row["Name of Securities"] || row["Name"] || row["證券名稱"] || row["__EMPTY_1"] || row["__EMPTY_2"] || Object.values(row)[1]; // 如果都沒有,使用第二個值

                const category = row["Category"] || row["Board Lot"] || "";

                if (!stockCode || !stockName) {
                    // 只在前 5 筆顯示警告,避免輸出過多
                    if (i < 5) {
                        logger.warn(`跳過無效資料 (行 ${i + 1}): ${JSON.stringify(row).substring(0, 200)}`);
                    }
                    failedCount++;
                    continue;
                }

                // 格式化股票代碼 (港股代碼格式: 00700)
                const formattedCode = String(stockCode).padStart(5, "0");

                await Stock.findOneAndUpdate(
                    { symbol: formattedCode, market: "HK" },
                    {
                        name: String(stockName),
                        market: "HK",
                        exchange: "HKEX",
                        type: "stock",
                        currency: "HKD",
                        dataSource: "hkex",
                        metadata: {
                            category: category,
                        },
                        isActive: true,
                        lastSyncedAt: new Date(),
                        syncStatus: "success",
                    },
                    { upsert: true, setDefaultsOnInsert: true }
                );

                successCount++;

                if ((i + 1) % 500 === 0) {
                    logger.progress(i + 1, data.length);
                }
            } catch (error) {
                logger.warn(`儲存失敗 (行 ${i + 1}):`, error);
                failedCount++;
            }
        }

        const duration = Date.now() - startTime;
        logger.success(`港股同步完成! 成功: ${successCount}, 失敗: ${failedCount}, 耗時: ${(duration / 1000).toFixed(2)}s`);

        return {
            success: true,
            market: "HK",
            source: "hkex",
            totalProcessed: data.length,
            successCount,
            failedCount,
            duration,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        logger.error("港股同步失敗", error);

        return {
            success: false,
            market: "HK",
            source: "hkex",
            totalProcessed: 0,
            successCount: 0,
            failedCount: 0,
            duration,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
