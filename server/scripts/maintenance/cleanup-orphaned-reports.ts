/**
 * 清理腳本: 刪除孤立的分析報告 (Orphaned Reports)
 *
 * 功能:
 * - 找出所有未被任何 AnalysisRequest (isDeleted: false) 的 workflow 參照的 AnalysisReport
 * - 支援 Dry Run 模式,先預覽會刪除的報告
 * - 執行實際刪除
 *
 * 使用方式:
 * # Dry Run (預覽模式)
 * npx ts-node -r tsconfig-paths/register scripts/cleanup-orphaned-reports.ts --dry-run
 *
 * # 實際執行刪除
 * npx ts-node -r tsconfig-paths/register scripts/cleanup-orphaned-reports.ts
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function cleanupOrphanedReports(dryRun: boolean = false) {
    try {
        // 連接資料庫
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        console.log("🔌 正在連接資料庫...");
        await mongoose.connect(mongoUri);
        console.log("✅ 資料庫連接成功\n");

        const db = mongoose.connection.db;
        if (!db) {
            throw new Error("無法取得資料庫連線實例");
        }

        const requestsCollection = db.collection("analysisrequests");
        const reportsCollection = db.collection("analysisreports");

        console.log("📊 正在分析資料...\n");

        // Step 1: 取得所有未軟刪除的 Request 中的 reportId
        console.log("🔍 Step 1: 收集所有有效的 Report ID...");
        const activeRequests = await requestsCollection.find({ isDeleted: { $ne: true } }).toArray();

        const validReportIds = new Set<string>();
        let totalWorkflowSteps = 0;

        for (const request of activeRequests) {
            if (request.workflow && Array.isArray(request.workflow)) {
                for (const step of request.workflow) {
                    totalWorkflowSteps++;
                    if (step.reportId) {
                        validReportIds.add(step.reportId.toString());
                    }
                }
            }
        }

        console.log(`   ✓ 找到 ${activeRequests.length} 個有效的 Request`);
        console.log(`   ✓ 總共 ${totalWorkflowSteps} 個 Workflow 步驟`);
        console.log(`   ✓ 收集到 ${validReportIds.size} 個有效的 Report ID\n`);

        // Step 2: 找出所有孤立的 Report
        console.log("🔍 Step 2: 尋找孤立的 Report...");
        const allReports = await reportsCollection.find({}).toArray();
        const orphanedReports = allReports.filter((report) => !validReportIds.has(report._id.toString()));

        console.log(`   ✓ 資料庫中總共有 ${allReports.length} 個 Report`);
        console.log(`   ✓ 找到 ${orphanedReports.length} 個孤立的 Report\n`);

        if (orphanedReports.length === 0) {
            console.log("✅ 沒有孤立的 Report 需要清理");
            return;
        }

        // Step 3: 顯示孤立的 Report 詳細資訊
        console.log("📋 孤立的 Report 列表:");
        console.log("─".repeat(80));
        orphanedReports.forEach((report, index) => {
            console.log(`${index + 1}. ID: ${report._id}`);
            console.log(`   Ticker: ${report.ticker}`);
            console.log(`   Trading Date: ${report.tradingDateStr}`);
            console.log(`   Analysis Type: ${report.analysisType}`);
            console.log(`   Market Phase: ${report.marketPhase || "N/A"}`);
            console.log(`   Created At: ${report.createdAt}`);
            console.log("─".repeat(80));
        });

        // // 將詳細資訊保存到 JSON 文件
        // const outputPath = path.resolve(__dirname, "orphaned-reports.json");
        // const reportData = orphanedReports.map((report) => ({
        //     id: report._id.toString(),
        //     ticker: report.ticker,
        //     tradingDateStr: report.tradingDateStr,
        //     analysisType: report.analysisType,
        //     marketPhase: report.marketPhase || "N/A",
        //     round: report.round || "N/A",
        //     createdAt: report.createdAt,
        // }));
        // fs.writeFileSync(outputPath, JSON.stringify(reportData, null, 2), "utf-8");
        // console.log(`\n💾 詳細資訊已保存到: ${outputPath}`);

        // Step 4: 執行刪除或顯示 Dry Run 訊息
        if (dryRun) {
            console.log("\n🔍 DRY RUN 模式");
            console.log(`⚠️  如果執行實際刪除,將會刪除上述 ${orphanedReports.length} 個孤立的 Report`);
            console.log("\n💡 若要執行實際刪除,請執行:");
            console.log("   npx ts-node -r tsconfig-paths/register scripts/cleanup-orphaned-reports.ts");
        } else {
            console.log("\n🗑️  正在執行刪除...");
            const orphanedIds = orphanedReports.map((report) => report._id);
            const result = await reportsCollection.deleteMany({
                _id: { $in: orphanedIds },
            });

            console.log(`✅ 成功刪除 ${result.deletedCount} 個孤立的 Report`);
        }
    } catch (error) {
        console.error("\n❌ 清理失敗:", error);
        process.exit(1);
    } finally {
        // 關閉資料庫連接
        await mongoose.connection.close();
        console.log("\n🔌 資料庫連接已關閉");
        process.exit(0);
    }
}

// 解析命令列參數
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");

if (dryRun) {
    console.log("🔍 執行模式: DRY RUN (預覽模式)\n");
} else {
    console.log("⚠️  執行模式: 實際刪除\n");
}

// 執行腳本
cleanupOrphanedReports(dryRun);
