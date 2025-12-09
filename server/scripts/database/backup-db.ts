/**
 * MongoDB 資料庫備份腳本
 *
 * 功能:
 * - 使用 mongodump 備份資料庫
 * - 壓縮為 ZIP 檔案
 * - 按年份/月份組織備份檔案
 * - 自動清理暫存目錄
 *
 * 使用方式:
 * npm run backup:db
 */

import { execSync } from "child_process";
import archiver from "archiver";
import fs from "fs/promises";
import path from "path";
import { format } from "date-fns";
import dotenv from "dotenv";
import { createWriteStream } from "fs";

// 解析命令列參數
const args = process.argv.slice(2);
const isProd = args.includes("--env=prod");

// 根據環境載入對應的 .env 檔案
const envFile = isProd ? ".env.prod" : ".env";
dotenv.config({ path: path.resolve(__dirname, `../${envFile}`) });

const ENV_NAME = isProd ? "🔴 生產環境 (PRODUCTION)" : "🟢 開發環境 (DEVELOPMENT)";
const BACKUP_SUBDIR = isProd ? "prod" : "dev";

/**
 * 壓縮目錄為 ZIP 檔案
 */
async function zipDirectory(sourceDir: string, outPath: string): Promise<void> {
    const archive = archiver("zip", { zlib: { level: 9 } });
    const stream = createWriteStream(outPath);

    return new Promise((resolve, reject) => {
        archive
            .directory(sourceDir, false)
            .on("error", (err: Error) => reject(err))
            .pipe(stream);

        stream.on("close", () => resolve());
        archive.finalize();
    });
}

/**
 * 取得目錄大小 (MB)
 */
async function getFileSize(filePath: string): Promise<number> {
    const stats = await fs.stat(filePath);
    return Math.round((stats.size / 1024 / 1024) * 100) / 100; // MB, 保留兩位小數
}

/**
 * 檢查 mongodump 是否可用
 */
function checkMongoDumpAvailable(): boolean {
    try {
        execSync("mongodump --version", { stdio: "pipe" });
        return true;
    } catch (error) {
        return false;
    }
}

async function backupDatabase() {
    try {
        // 0. 顯示環境資訊
        console.log("=".repeat(60));
        console.log(`🌐 ${ENV_NAME}`);
        console.log("=".repeat(60));

        // 如果是生產環境,額外確認
        if (isProd) {
            console.log("⚠️  您即將備份生產環境資料庫!");
            console.log("請確認您有權限執行此操作\n");
        }

        // 1. 檢查 mongodump 是否可用
        console.log("🔍 檢查 mongodump 工具...");
        if (!checkMongoDumpAvailable()) {
            console.error("\n" + "=".repeat(60));
            console.error("❌ 找不到 mongodump 工具!");
            console.error("=".repeat(60));
            console.error("請先安裝 MongoDB Database Tools:");
            console.error("1. 下載: https://www.mongodb.com/try/download/database-tools");
            console.error("2. 安裝後確認 mongodump 已加入系統 PATH");
            console.error("3. 重新開啟終端機後再試");
            console.error("=".repeat(60));
            process.exit(1);
        }
        console.log("✅ mongodump 工具已就緒\n");

        // 2. 讀取 MongoDB 連接資訊
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            console.error("❌ 找不到 MONGODB_URI 環境變數!");
            console.error(`請在 ${envFile} 中設定 MONGODB_URI`);
            process.exit(1);
        }
        console.log("🔌 MongoDB URI:", mongoUri.replace(/\/\/.*@/, "//*****@")); // 隱藏密碼

        // 3. 建立時間戳記
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const timestamp = format(now, "yyyyMMdd_HHmmss_SSS");

        // 4. 建立目標目錄結構
        const backupDir = path.join(__dirname, "../backups", BACKUP_SUBDIR, String(year), month);
        const backupFile = path.join(backupDir, `${timestamp}.zip`);
        const tempDir = path.join(__dirname, "../backups/temp", `backup_${timestamp}`);

        console.log(`📁 備份目錄: backups/${BACKUP_SUBDIR}/${year}/${month}/`);
        console.log(`📦 備份檔案: ${path.basename(backupFile)}`);

        // 建立目錄
        await fs.mkdir(backupDir, { recursive: true });
        await fs.mkdir(tempDir, { recursive: true });

        // 5. 執行 mongodump
        console.log("\n🚀 開始備份資料庫...");
        const startTime = Date.now();

        try {
            execSync(`mongodump --uri="${mongoUri}" --out="${tempDir}"`, {
                stdio: "inherit",
            });
        } catch (error: any) {
            console.error("\n❌ mongodump 執行失敗");
            console.error("請確認:");
            console.error("1. MongoDB Database Tools 已安裝");
            console.error("2. MongoDB 服務正在運行");
            console.error("3. 連接字串正確");
            throw error;
        }

        const dumpDuration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ 資料庫備份完成 (耗時: ${dumpDuration}s)`);

        // 6. 壓縮為 ZIP
        console.log("\n📦 壓縮備份檔案...");
        const zipStartTime = Date.now();
        await zipDirectory(tempDir, backupFile);
        const zipDuration = ((Date.now() - zipStartTime) / 1000).toFixed(2);
        console.log(`✅ 壓縮完成 (耗時: ${zipDuration}s)`);

        // 7. 清理暫存目錄
        console.log("\n🧹 清理暫存目錄...");
        await fs.rm(tempDir, { recursive: true, force: true });
        console.log("✅ 暫存目錄已清理");

        // 8. 輸出結果
        const fileSize = await getFileSize(backupFile);
        const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);

        console.log("\n" + "=".repeat(60));
        console.log("🎉 備份成功!");
        console.log("=".repeat(60));
        console.log(`📂 備份位置: ${backupFile}`);
        console.log(`📊 檔案大小: ${fileSize} MB`);
        console.log(`⏱️  總耗時: ${totalDuration}s`);
        console.log("=".repeat(60));
    } catch (error: any) {
        console.error("\n" + "=".repeat(60));
        console.error("❌ 備份失敗!");
        console.error("=".repeat(60));
        console.error("錯誤訊息:", error.message);
        console.error("=".repeat(60));
        process.exit(1);
    }
}

// 執行備份
backupDatabase();
