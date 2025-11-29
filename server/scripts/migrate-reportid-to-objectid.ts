/**
 * 資料遷移腳本: 將 AnalysisRequest.workflow.reportId 從字串轉換為 ObjectId
 *
 * 背景:
 * - 原本 reportId 欄位型態為 String
 * - 後來改為 Schema.Types.ObjectId 以符合 MongoDB 最佳實踐
 * - 此腳本用於遷移舊資料,確保所有 reportId 都是 ObjectId 格式
 *
 * 使用方式:
 * npx ts-node --transpile-only scripts/migrate-reportid-to-objectid.ts
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function migrateReportIds() {
    try {
        // 連接資料庫
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        console.log("🔌 正在連接資料庫...");
        await mongoose.connect(mongoUri);
        console.log("✅ 資料庫連接成功\n");

        // 直接使用 MongoDB collection
        const db = mongoose.connection.db;
        if (!db) {
            throw new Error("無法取得資料庫連線實例");
        }
        const collection = db.collection("analysisrequests");

        // 統計資訊
        let totalRequests = 0;
        let updatedRequests = 0;
        let totalReportIds = 0;
        let convertedReportIds = 0;
        let skippedReportIds = 0;
        let invalidReportIds = 0;

        // 查詢所有分析請求
        const requests = await collection.find({}).toArray();
        totalRequests = requests.length;
        console.log(`📊 找到 ${totalRequests} 個分析請求\n`);

        // 遍歷每個請求
        for (const request of requests) {
            let requestModified = false;
            const updates: any[] = [];

            // 檢查 workflow 中的每個 step
            if (request.workflow && Array.isArray(request.workflow)) {
                for (let i = 0; i < request.workflow.length; i++) {
                    const step = request.workflow[i];

                    if (step.reportId) {
                        totalReportIds++;

                        // 檢查 reportId 是否已經是 ObjectId
                        if (step.reportId instanceof mongoose.Types.ObjectId) {
                            skippedReportIds++;
                            continue;
                        }

                        // 如果是字串,嘗試轉換為 ObjectId
                        if (typeof step.reportId === "string") {
                            try {
                                // 驗證字串是否為有效的 ObjectId 格式
                                if (mongoose.Types.ObjectId.isValid(step.reportId)) {
                                    // 準備更新操作
                                    const newObjectId = new mongoose.Types.ObjectId(step.reportId);
                                    updates.push({
                                        index: i,
                                        oldValue: step.reportId,
                                        newValue: newObjectId,
                                        stepLabel: step.label || "未命名步驟",
                                    });
                                    convertedReportIds++;
                                    requestModified = true;
                                } else {
                                    invalidReportIds++;
                                    console.warn(`  ⚠️  無效的 reportId 格式: ${step.reportId} (步驟: ${step.label || "未命名"})`);
                                }
                            } catch (error: any) {
                                invalidReportIds++;
                                console.error(`  ❌ 轉換失敗: ${step.reportId} - ${error.message}`);
                            }
                        }
                    }
                }
            }

            // 如果有修改,執行批次更新
            if (requestModified && updates.length > 0) {
                // 建立更新操作
                const updateOps: any = {};
                for (const update of updates) {
                    updateOps[`workflow.${update.index}.reportId`] = update.newValue;
                    console.log(`  ✓ 轉換 reportId: ${update.stepLabel}`);
                    console.log(`    舊值 (string): ${update.oldValue}`);
                    console.log(`    新值 (ObjectId): ${update.newValue}`);
                }

                // 執行更新
                await collection.updateOne({ _id: request._id }, { $set: updateOps });

                updatedRequests++;
                console.log(`✅ 已更新請求: ${request.requestId} (${request.ticker})\n`);
            }
        }

        // 輸出統計結果
        console.log("\n" + "=".repeat(60));
        console.log("📊 遷移統計結果");
        console.log("=".repeat(60));
        console.log(`總分析請求數:        ${totalRequests}`);
        console.log(`已更新的請求數:      ${updatedRequests}`);
        console.log(`總 reportId 數量:    ${totalReportIds}`);
        console.log(`已轉換的 reportId:   ${convertedReportIds} ✓`);
        console.log(`已是 ObjectId (跳過): ${skippedReportIds} ⏭️`);
        console.log(`無效的 reportId:     ${invalidReportIds} ⚠️`);
        console.log("=".repeat(60));

        if (convertedReportIds > 0) {
            console.log("\n🎉 資料遷移完成!");
        } else if (skippedReportIds > 0) {
            console.log("\n✅ 所有資料已經是正確格式,無需遷移");
        } else {
            console.log("\n📝 沒有找到需要遷移的 reportId");
        }

        if (invalidReportIds > 0) {
            console.log(`\n⚠️  警告: 發現 ${invalidReportIds} 個無效的 reportId,請手動檢查`);
        }
    } catch (error) {
        console.error("\n❌ 遷移失敗:", error);
        process.exit(1);
    } finally {
        // 關閉資料庫連接
        await mongoose.connection.close();
        console.log("\n🔌 資料庫連接已關閉");
        process.exit(0);
    }
}

// 執行腳本
migrateReportIds();
