/**
 * 初始化使用者腳本
 * 建立一個管理員帳號和一個普通使用者帳號
 *
 * 使用方式:
 * npx ts-node scripts/seed-users.ts
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { User } from "../../src/models/User";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// 預設使用者資料
const defaultUsers = [
    {
        username: "admin",
        email: "admin@tradingagent.com",
        password: "Admin@123456", // 請在實際使用時修改此密碼
        displayName: "系統管理員",
        role: "admin" as const,
        isEmailVerified: true, // 管理員預設已驗證
    },
    {
        username: "user",
        email: "user@tradingagent.com",
        password: "User@123456", // 請在實際使用時修改此密碼
        displayName: "測試使用者",
        role: "user" as const,
        isEmailVerified: true, // 測試帳號預設已驗證
    },
];

async function seedUsers() {
    try {
        // 連接資料庫
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        console.log("🔌 正在連接資料庫...");
        await mongoose.connect(mongoUri);
        console.log("✅ 資料庫連接成功");

        // 檢查是否已有使用者
        const existingUserCount = await User.countDocuments();
        if (existingUserCount > 0) {
            console.log(`⚠️  資料庫中已有 ${existingUserCount} 個使用者`);
            console.log("是否要繼續建立預設使用者? (可能會有重複帳號錯誤)");
        }

        // 建立使用者
        for (const userData of defaultUsers) {
            try {
                // 檢查使用者是否已存在
                const existingUser = await User.findOne({
                    $or: [{ username: userData.username }, { email: userData.email }],
                });

                if (existingUser) {
                    console.log(`⏭️  使用者 "${userData.username}" 已存在，跳過建立`);
                    continue;
                }

                // 建立新使用者 (密碼會自動被 pre-save hook 加密)
                const user = new User(userData);
                await user.save();

                console.log(`✅ 成功建立使用者: ${userData.username} (${userData.role})`);
                console.log(`   - Email: ${userData.email}`);
                console.log(`   - 初始密碼: ${userData.password}`);
                console.log(`   - 已驗證: ${userData.isEmailVerified}`);
            } catch (error: any) {
                if (error.code === 11000) {
                    console.error(`❌ 使用者 "${userData.username}" 建立失敗: 帳號或 Email 已存在`);
                } else {
                    console.error(`❌ 使用者 "${userData.username}" 建立失敗:`, error.message);
                }
            }
        }

        console.log("\n🎉 使用者初始化完成!");
        console.log("\n⚠️  重要提醒:");
        console.log("1. 請立即登入並修改預設密碼");
        console.log("2. 請勿在生產環境使用這些預設密碼");
        console.log("3. 建議在 .env 中設定強密碼後再執行此腳本\n");
    } catch (error) {
        console.error("❌ 初始化失敗:", error);
        process.exit(1);
    } finally {
        // 關閉資料庫連接
        await mongoose.connection.close();
        console.log("🔌 資料庫連接已關閉");
        process.exit(0);
    }
}

// 執行腳本
seedUsers();
