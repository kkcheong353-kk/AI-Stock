// 股票資料同步腳本
// 同步所有市場: npx ts-node -r tsconfig-paths/register scripts/sync-stocks/index.ts
// 只同步美股: npx ts-node -r tsconfig-paths/register scripts/sync-stocks/index.ts us
// 只同步港股: npx ts-node -r tsconfig-paths/register scripts/sync-stocks/index.ts hk
// 只同步 A 股: npx ts-node -r tsconfig-paths/register scripts/sync-stocks/index.ts cn

/// <reference types="node" />

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";
import { syncUSStocks } from "./sync-us-stocks";
import { syncHKStocks } from "./sync-hk-stocks";
import { syncCNStocks } from "./sync-cn-stocks";
import { SyncResult } from "./types";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

async function main() {
    // 取得命令列參數
    const market = process.argv[2]?.toLowerCase();

    console.log("🚀 開始股票資料同步...\n");
    console.log("=".repeat(60));

    const startTime = Date.now();

    try {
        // 連接資料庫
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        await mongoose.connect(mongoUri);
        console.log("✅ MongoDB 連線成功\n");

        const results: SyncResult[] = [];

        // 根據參數決定同步哪些市場
        if (!market || market === "all") {
            // 同步所有市場
            console.log("📝 同步所有市場 (US, HK, CN)\n");
            const [usResult, hkResult, cnResult] = await Promise.all([syncUSStocks(), syncHKStocks(), syncCNStocks()]);
            results.push(usResult, hkResult, cnResult);
        } else if (market === "us") {
            console.log("📝 只同步美股 (US)\n");
            const usResult = await syncUSStocks();
            results.push(usResult);
        } else if (market === "hk") {
            console.log("📝 只同步港股 (HK)\n");
            const hkResult = await syncHKStocks();
            results.push(hkResult);
        } else if (market === "cn") {
            console.log("📝 只同步 A 股 (CN)\n");
            const cnResult = await syncCNStocks();
            results.push(cnResult);
        } else {
            console.error(`❌ 無效的市場參數: ${market}`);
            console.log("\n💡 使用方式:");
            console.log("   npx ts-node -r tsconfig-paths/register scripts/sync-stocks/index.ts [market]");
            console.log("\n   market 可選值: us, hk, cn, all (預設)");
            process.exit(1);
        }

        // 輸出總結
        console.log("\n" + "=".repeat(60));
        console.log("📊 同步結果總結");
        console.log("=".repeat(60));

        let totalSuccess = 0;
        let totalFailed = 0;

        results.forEach((result) => {
            const status = result.success ? "✅" : "❌";
            console.log(`\n${status} ${result.market} (${result.source})`);
            console.log(`   處理: ${result.totalProcessed} 檔`);
            console.log(`   成功: ${result.successCount} 檔`);
            console.log(`   失敗: ${result.failedCount} 檔`);
            console.log(`   耗時: ${(result.duration / 1000).toFixed(2)}s`);
            if (result.error) {
                console.log(`   錯誤: ${result.error}`);
            }

            totalSuccess += result.successCount;
            totalFailed += result.failedCount;
        });

        const totalDuration = Date.now() - startTime;
        console.log("\n" + "=".repeat(60));
        console.log("🎉 全部同步完成!");
        console.log(`   總成功: ${totalSuccess} 檔`);
        console.log(`   總失敗: ${totalFailed} 檔`);
        console.log(`   總耗時: ${(totalDuration / 1000).toFixed(2)}s`);
        console.log("=".repeat(60) + "\n");
    } catch (error: any) {
        console.error("\n❌ 同步過程發生錯誤:", error.message);

        // 提供具體的錯誤建議
        if (error.code === "ECONNREFUSED") {
            console.log("\n💡 無法連接到 MongoDB:");
            console.log("   1. 檢查 MongoDB 是否正在運行");
            console.log("   2. 檢查 MONGODB_URI 環境變數是否正確");
        } else if (error.message?.includes("timeout")) {
            console.log("\n💡 連線超時:");
            console.log("   1. 檢查網路連接");
            console.log("   2. 檢查防火牆設定");
        }

        process.exit(1);
    } finally {
        // 清理資源
        await mongoose.connection.close();
        console.log("\n🔌 資料庫連接已關閉");
    }
}

// 執行主函式
main()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
