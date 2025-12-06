/**
 * MongoDB 資料庫還原腳本
 *
 * 功能:
 * - 從 ZIP 備份檔案還原資料庫
 * - 支援指定備份檔案或自動選擇最新備份
 * - 使用 mongorestore 還原資料
 * - 自動清理暫存目錄
 *
 * 使用方式:
 * npm run restore:db                                          # 使用最新備份
 * npm run restore:db -- --file=backups/2025/01/20250115_143045_123.zip  # 指定備份檔案
 */

import { execSync } from "child_process";
import extract from "extract-zip";
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import readline from "readline/promises";

// 解析命令列參數
const args = process.argv.slice(2);
const isProd = args.some((arg) => arg === "--env=prod");

// 根據環境載入對應的 .env 檔案
const envFile = isProd ? ".env.prod" : ".env";
dotenv.config({ path: path.resolve(__dirname, `../${envFile}`) });

const ENV_NAME = isProd ? "🔴 生產環境 (PRODUCTION)" : "🟢 開發環境 (DEVELOPMENT)";
const BACKUP_SUBDIR = isProd ? "prod" : "dev";

/**
 * 找出最新的備份檔案
 */
async function findLatestBackup(): Promise<string | null> {
    const backupRoot = path.join(__dirname, "../backups", BACKUP_SUBDIR);
    const allFiles: string[] = [];

    // 遞迴搜尋所有 .zip 檔案
    async function scanDir(dir: string) {
        try {
            const entries = await fs.readdir(dir, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    await scanDir(fullPath);
                } else if (entry.name.endsWith(".zip")) {
                    allFiles.push(fullPath);
                }
            }
        } catch (error) {
            // 目錄不存在或無權限,跳過
        }
    }

    await scanDir(backupRoot);
    if (allFiles.length === 0) return null;

    // 按檔名排序 (因為檔名格式為 yyyyMMdd_HHmmss_sss,字典序即為時間序)
    allFiles.sort().reverse();
    return allFiles[0];
}

/**
 * 解析命令列參數
 */
function parseArgs(): { file?: string } {
    const args = process.argv.slice(2);
    const result: { file?: string } = {};

    for (const arg of args) {
        if (arg.startsWith("--file=")) {
            result.file = arg.substring(7);
        }
    }

    return result;
}

/**
 * 取得檔案大小 (MB)
 */
async function getFileSize(filePath: string): Promise<number> {
    const stats = await fs.stat(filePath);
    return Math.round((stats.size / 1024 / 1024) * 100) / 100; // MB, 保留兩位小數
}

/**
 * 檢查 mongorestore 是否可用
 */
function checkMongoRestoreAvailable(): boolean {
    try {
        execSync("mongorestore --version", { stdio: "pipe" });
        return true;
    } catch (error) {
        return false;
    }
}

/**
 * 從 MongoDB URI 中提取資料庫名稱
 * @param uri MongoDB 連接字串
 * @returns 資料庫名稱,如果未指定則返回 null
 */
function extractDatabaseFromUri(uri: string): string | null {
    try {
        // MongoDB URI 格式:
        // mongodb://host:port/database
        // mongodb+srv://user:pass@host/database
        // mongodb+srv://user:pass@host/database?options

        // 移除查詢參數
        const uriWithoutQuery = uri.split("?")[0];

        // 提取路徑部分 (最後一個 / 之後的內容)
        const parts = uriWithoutQuery.split("/");
        const dbName = parts[parts.length - 1];

        // 如果資料庫名稱為空或只是空白,返回 null
        return dbName && dbName.trim() !== "" ? dbName.trim() : null;
    } catch (error) {
        return null;
    }
}

async function restoreDatabase() {
    try {
        // 0. 顯示環境資訊
        console.log("=".repeat(60));
        console.log(`🌐 ${ENV_NAME}`);
        console.log("=".repeat(60));

        // 如果是生產環境,額外警告
        if (isProd) {
            console.log("⚠️  您即將還原生產環境資料庫!");
            console.log("此操作將完全覆蓋生產環境的所有資料!");
            console.log("請確認您有權限並充分理解此操作的影響\n");
        }

        // 1. 檢查 mongorestore 是否可用
        console.log("🔍 檢查 mongorestore 工具...");
        if (!checkMongoRestoreAvailable()) {
            console.error("\n" + "=".repeat(60));
            console.error("❌ 找不到 mongorestore 工具!");
            console.error("=".repeat(60));
            console.error("請先安裝 MongoDB Database Tools:");
            console.error("1. 下載: https://www.mongodb.com/try/download/database-tools");
            console.error("2. 安裝後確認 mongorestore 已加入系統 PATH");
            console.error("3. 重新開啟終端機後再試");
            console.error("=".repeat(60));
            process.exit(1);
        }
        console.log("✅ mongorestore 工具已就緒\n");

        // 2. 解析命令列參數
        const args = parseArgs();
        let backupFile: string | null = null;

        if (args.file) {
            // 使用指定的備份檔案
            backupFile = path.isAbsolute(args.file) ? args.file : path.join(process.cwd(), args.file);
            console.log(`📂 使用指定備份: ${backupFile}`);
        } else {
            // 自動尋找最新備份
            console.log("🔍 搜尋最新備份...");
            backupFile = await findLatestBackup();

            if (!backupFile) {
                console.error("\n❌ 找不到任何備份檔案!");
                console.error("請確認 backups/ 目錄中有備份檔案");
                process.exit(1);
            }

            console.log(`✅ 找到最新備份: ${backupFile}`);
        }

        // 3. 驗證備份檔案存在
        try {
            await fs.access(backupFile);
        } catch (error) {
            console.error(`\n❌ 備份檔案不存在: ${backupFile}`);
            process.exit(1);
        }

        const fileSize = await getFileSize(backupFile);
        console.log(`📊 備份檔案大小: ${fileSize} MB`);

        // 4. 詢問使用者確認
        console.log("\n" + "=".repeat(60));
        if (isProd) {
            console.log("⚠️  警告: 此操作將覆蓋生產環境資料庫!");
        } else {
            console.log("⚠️  警告: 此操作將覆蓋現有資料庫!");
        }
        console.log("=".repeat(60));

        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
        });

        // 生產環境需要輸入完整的確認詞
        let confirmText = "yes";
        let promptText = "是否繼續? (yes/no): ";

        if (isProd) {
            confirmText = "RESTORE PRODUCTION";
            promptText = `請輸入 "${confirmText}" 以確認還原生產環境: `;
        }

        const answer = await rl.question(promptText);
        rl.close();

        if (answer !== confirmText) {
            console.log("\n❌ 還原已取消");
            process.exit(0);
        }

        // 5. 讀取 MongoDB 連接資訊
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            console.error("❌ 找不到 MONGODB_URI 環境變數!");
            console.error(`請在 ${envFile} 中設定 MONGODB_URI`);
            process.exit(1);
        }
        console.log("\n🔌 MongoDB URI:", mongoUri.replace(/\/\/.*@/, "//*****@")); // 隱藏密碼

        // 5.1 驗證 URI 中是否包含資料庫名稱
        console.log("\n🔍 驗證 MongoDB URI 配置...");
        const dbNameInUri = extractDatabaseFromUri(mongoUri);
        if (!dbNameInUri) {
            console.error("\n" + "=".repeat(60));
            console.error("❌ MongoDB URI 中未指定資料庫名稱!");
            console.error("=".repeat(60));
            console.error("請在 URI 中明確指定要還原的資料庫名稱。");
            console.error("\n正確格式範例:");
            console.error("  mongodb://localhost:27017/tradingagent");
            console.error("  mongodb+srv://user:pass@host/tradingagent");
            console.error("\n目前的 URI 格式:");
            console.error(`  ${mongoUri.replace(/\/\/.*@/, "//*****@")}`);
            console.error("\n請修改 ${envFile} 中的 MONGODB_URI 設定。");
            console.error("=".repeat(60));
            process.exit(1);
        }
        console.log(`✅ 目標資料庫: ${dbNameInUri}`);

        // 6. 解壓縮備份檔案
        const tempDir = path.join(__dirname, "../backups/temp", `restore_${Date.now()}`);
        await fs.mkdir(tempDir, { recursive: true });

        console.log("\n📦 解壓縮備份檔案...");
        const extractStartTime = Date.now();
        await extract(backupFile, { dir: tempDir });
        const extractDuration = ((Date.now() - extractStartTime) / 1000).toFixed(2);
        console.log(`✅ 解壓縮完成 (耗時: ${extractDuration}s)`);

        // 7. 執行 mongorestore
        console.log("\n🚀 開始還原資料庫...");
        const restoreStartTime = Date.now();

        // 找出解壓縮後的資料庫目錄
        // mongodump 會建立一個以資料庫名稱命名的子目錄
        const entries = await fs.readdir(tempDir, { withFileTypes: true });
        const dbDir = entries.find((entry) => entry.isDirectory());

        if (!dbDir) {
            console.error("\n❌ 備份檔案格式錯誤: 找不到資料庫目錄");
            await fs.rm(tempDir, { recursive: true, force: true });
            process.exit(1);
        }

        const dbPath = path.join(tempDir, dbDir.name);
        console.log(`📁 資料庫目錄: ${dbDir.name}`);

        try {
            // 使用 --nsInclude 來指定要還原的資料庫
            execSync(`mongorestore --uri="${mongoUri}" --drop --dir="${dbPath}"`, {
                stdio: "inherit",
            });

            // // 使用 --nsFrom 和 --nsTo 明確指定命名空間映射
            // // 這確保資料能正確還原到目標資料庫,特別是在 MongoDB Atlas 環境
            // // 注意: 使用 --nsFrom/--nsTo 時,--dir 必須指向包含資料庫目錄的父目錄
            // const dbName = dbDir.name; // 例如: "tradingagent"
            // execSync(`mongorestore --uri="${mongoUri}" --drop --nsFrom="${dbName}.*" --nsTo="${dbName}.*" --dir="${tempDir}"`, {
            //     stdio: "inherit",
            // });
        } catch (error: any) {
            console.error("\n❌ mongorestore 執行失敗");
            console.error("請確認:");
            console.error("1. MongoDB Database Tools 已安裝");
            console.error("2. MongoDB 服務正在運行");
            console.error("3. 連接字串正確");
            throw error;
        }

        const restoreDuration = ((Date.now() - restoreStartTime) / 1000).toFixed(2);
        console.log(`✅ 資料庫還原完成 (耗時: ${restoreDuration}s)`);

        // 8. 清理暫存目錄
        console.log("\n🧹 清理暫存目錄...");
        await fs.rm(tempDir, { recursive: true, force: true });
        console.log("✅ 暫存目錄已清理");

        // 9. 輸出結果
        const totalDuration = ((Date.now() - extractStartTime) / 1000).toFixed(2);

        console.log("\n" + "=".repeat(60));
        console.log("🎉 還原成功!");
        console.log("=".repeat(60));
        console.log(`📂 備份來源: ${backupFile}`);
        console.log(`⏱️  總耗時: ${totalDuration}s`);
        console.log("=".repeat(60));
    } catch (error: any) {
        console.error("\n" + "=".repeat(60));
        console.error("❌ 還原失敗!");
        console.error("=".repeat(60));
        console.error("錯誤訊息:", error.message);
        console.error("=".repeat(60));
        process.exit(1);
    }
}

// 執行還原
restoreDatabase();
