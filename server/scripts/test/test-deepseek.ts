// 測試 DeepSeek Provider 整合
// npx ts-node -r tsconfig-paths/register scripts/test-deepseek.ts

import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";
import { AppConfigService } from "../../src/services/config/AppConfigService";
import { LLMProviderFactory } from "../../src/config/llmConfigs";

// 載入環境變數
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

async function testDeepSeek() {
    console.log("🧪 測試 DeepSeek Provider 整合\n");
    console.log("=".repeat(60));

    try {
        // 連接資料庫
        const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";
        await mongoose.connect(mongoUri);
        console.log("✅ 資料庫連接成功\n");

        // 獲取 AppConfig
        const config = await AppConfigService.getConfig();

        // 查找 DeepSeek Key
        const deepseekKeys = config.apiKeys.llm.filter((k) => k.provider === "deepseek" && k.isActive);

        if (deepseekKeys.length === 0) {
            console.log("❌ 未找到啟用的 DeepSeek API Key");
            console.log("\n💡 請先在設定頁面添加 DeepSeek API Key");
            console.log("   Provider: deepseek");
            console.log("   Model: deepseek-chat");
            console.log("   Roles: quick, deep");
            return;
        }

        const keyConfig = deepseekKeys[0];
        console.log(`📋 使用 DeepSeek Key:`);
        console.log(`   Model: ${keyConfig.model}`);
        console.log(`   Roles: ${keyConfig.roles.join(", ")}`);
        console.log(`   Usage: ${keyConfig.usageCount}\n`);

        // 創建 LLM 實例
        console.log("🔍 創建 LLM 實例...");
        const llm = await LLMProviderFactory.createInstance(keyConfig.provider, {
            model: keyConfig.model,
            temperature: keyConfig.llmConfig?.temperature ?? 0.3,
            maxOutputTokens: keyConfig.llmConfig?.maxOutputTokens ?? 8192,
            apiKey: keyConfig.key,
        });
        console.log("✅ LLM 實例創建成功\n");

        // 測試 1: 簡單對話
        console.log("💬 測試 1: 簡單對話");
        const start1 = Date.now();
        const response1 = await llm.invoke("Say 'Hello' in Traditional Chinese.");
        const duration1 = Date.now() - start1;

        console.log(`   回應: ${response1.content}`);
        console.log(`   耗時: ${duration1}ms`);
        console.log("   ✅ 測試 1 通過\n");

        // 測試 2: 股票分析
        console.log("💬 測試 2: 股票分析（繁體中文）");
        const prompt2 = "請用繁體中文，用一句話說明什麼是市盈率（P/E Ratio）。";
        const start2 = Date.now();
        const response2 = await llm.invoke(prompt2);
        const duration2 = Date.now() - start2;

        console.log(`   回應: ${response2.content}`);
        console.log(`   耗時: ${duration2}ms`);
        console.log("   ✅ 測試 2 通過\n");

        // 總結
        console.log("=".repeat(60));
        console.log("🎉 所有測試通過！");
        console.log(`   平均回應時間: ${Math.round((duration1 + duration2) / 2)}ms`);
        console.log("=".repeat(60));
    } catch (error: any) {
        console.error("\n❌ 測試失敗:", error.message);

        if (error.response?.status === 401) {
            console.log("\n💡 API Key 無效，請檢查:");
            console.log("   1. DeepSeek API Key 是否正確");
            console.log("   2. API Key 是否已啟用");
        } else if (error.message?.includes("rate limit")) {
            console.log("\n💡 達到速率限制，請稍後再試");
        }
    } finally {
        await mongoose.connection.close();
        console.log("\n🔌 資料庫連接已關閉");
    }
}

// 執行測試
testDeepSeek()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
