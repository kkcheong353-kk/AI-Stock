/**
 * 清理腳本: 永久刪除已軟刪除 (Soft Deleted) 的分析請求
 *
 * 功能:
 * - 搜尋所有 isDeleted: true 的 AnalysisRequest
 * - 執行物理刪除 (Hard Delete)
 *
 * 使用方式:
 * npx ts-node --transpile-only scripts/cleanup-soft-deleted-requests.ts
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function cleanupSoftDeletedRequests() {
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

        // 查詢已軟刪除的請求
        const query = { isDeleted: true };
        const count = await collection.countDocuments(query);

        console.log(`📊 找到 ${count} 個已軟刪除的分析請求`);

        if (count === 0) {
            console.log("✅ 沒有需要清理的請求");
            return;
        }

        // 詢問確認 (這裡直接執行，因為是腳本)
        console.log("🗑️  正在執行刪除...");
        const result = await collection.deleteMany(query);

        console.log(`✅ 成功刪除 ${result.deletedCount} 筆請求`);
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

// 執行腳本
cleanupSoftDeletedRequests();
