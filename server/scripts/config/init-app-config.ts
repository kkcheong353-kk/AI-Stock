// Initialize AppConfig in MongoDB from environment variables
// Run with: npx ts-node -r tsconfig-paths/register scripts/config/init-app-config.ts

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { ENV } from "../../src/config/env";
import { AppConfig, IAppConfig, ILLMApiKeyConfig, IDataApiKeyConfig } from "../../src/models/AppConfig";

async function initAppConfig() {
    try {
        console.log("🔌 正在連接 MongoDB...");
        await mongoose.connect(ENV.MONGODB_URI);
        console.log("✅ MongoDB 連接成功\n");

        // 檢查配置是否已存在
        const existingConfig = await AppConfig.findOne();
        if (existingConfig) {
            console.log("ℹ️  AppConfig 已存在,跳過初始化");
            console.log(`   配置 ID: ${existingConfig._id}`);
            console.log(`   版本: ${existingConfig.version}`);
            console.log(`   建立時間: ${existingConfig.createdAt}`);
            console.log("\n💡 如需重新初始化,請先刪除現有配置:");
            console.log("   db.appconfigs.deleteMany({})");
            process.exit(0);
        }

        console.log("🚀 從環境變數初始化 AppConfig...\n");

        // === 準備 LLM API Keys ===
        const llmKeys: Partial<ILLMApiKeyConfig>[] = [];

        if (ENV.GOOGLE_GENAI_API_KEY) {
            llmKeys.push({
                key: ENV.GOOGLE_GENAI_API_KEY,
                provider: "google",
                model: process.env.GOOGLE_MODEL || "gemini-2.0-flash-exp",
                roles: ["quick", "deep"],
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "從 .env 匯入",
            });
            console.log("✅ 已新增 Google Gemini API Key");
        }

        if (process.env.DEEPSEEK_API_KEY) {
            llmKeys.push({
                key: process.env.DEEPSEEK_API_KEY,
                provider: "deepseek",
                model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
                roles: ["quick", "deep"],
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "從 .env 匯入",
            });
            console.log("✅ 已新增 DeepSeek API Key");
        }

        if (process.env.OPENAI_API_KEY) {
            llmKeys.push({
                key: process.env.OPENAI_API_KEY,
                provider: "openai",
                model: process.env.OPENAI_MODEL || "gpt-4o",
                roles: ["quick", "deep"],
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "從 .env 匯入",
            });
            console.log("✅ 已新增 OpenAI API Key");
        }

        if (process.env.ANTHROPIC_API_KEY) {
            llmKeys.push({
                key: process.env.ANTHROPIC_API_KEY,
                provider: "anthropic",
                model: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022",
                roles: ["quick", "deep"],
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "從 .env 匯入",
            });
            console.log("✅ 已新增 Anthropic API Key");
        }

        if (llmKeys.length === 0) {
            console.log("⚠️  未找到任何 LLM API Key");
            console.log("   請在 .env 中設定以下任一變數:");
            console.log("   - GOOGLE_GENAI_API_KEY");
            console.log("   - DEEPSEEK_API_KEY");
            console.log("   - OPENAI_API_KEY");
            console.log("   - ANTHROPIC_API_KEY");
        }

        // === 準備 Data API Keys ===
        const dataKeys: Partial<IDataApiKeyConfig>[] = [];

        if (ENV.ALPHA_VANTAGE_API_KEY) {
            dataKeys.push({
                key: ENV.ALPHA_VANTAGE_API_KEY,
                provider: "alphaVantage",
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "從 .env 匯入",
            });
            console.log("✅ 已新增 Alpha Vantage API Key");
        }

        if (process.env.YAHOO_FINANCE_API_KEY) {
            dataKeys.push({
                key: process.env.YAHOO_FINANCE_API_KEY,
                provider: "yahooFinance",
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "從 .env 匯入",
            });
            console.log("✅ 已新增 Yahoo Finance API Key");
        }

        if (dataKeys.length === 0) {
            console.log("⚠️  未找到任何 Data API Key");
            console.log("   請在 .env 中設定以下任一變數:");
            console.log("   - ALPHA_VANTAGE_API_KEY");
            console.log("   - YAHOO_FINANCE_API_KEY");
        }

        console.log("");

        // === 建立配置物件 ===
        const newConfig: Partial<IAppConfig> = {
            apiKeys: {
                llm: llmKeys as any,
                data: dataKeys as any,
            },
            llmRoleDefaults: {
                quick: {
                    temperature: 0.3,
                    maxOutputTokens: 8192,
                },
                deep: {
                    temperature: 0.7,
                    maxOutputTokens: 8192,
                },
            },
            virtualModes: {
                market: ENV.VIRTUAL_MODE_MARKET,
                news: ENV.VIRTUAL_MODE_NEWS,
                fundamentals: ENV.VIRTUAL_MODE_FUNDAMENTALS,
                bull: ENV.VIRTUAL_MODE_BULL,
                bear: ENV.VIRTUAL_MODE_BEAR,
                researchManager: ENV.VIRTUAL_MODE_RESEARCH_MANAGER,
                trader: ENV.VIRTUAL_MODE_TRADER,
                risky: ENV.VIRTUAL_MODE_RISKY,
                safe: ENV.VIRTUAL_MODE_SAFE,
                neutral: ENV.VIRTUAL_MODE_NEUTRAL,
                riskJudge: ENV.VIRTUAL_MODE_RISK_JUDGE,
            },
            analysisParams: {
                maxDebateRounds: ENV.MAX_DEBATE_ROUNDS,
                maxRiskDebateRounds: ENV.MAX_RISK_DEBATE_ROUNDS,
                marketDataLookbackMonths: ENV.MARKET_DATA_LOOKBACK_MONTHS,
                companyNewsLookbackDays: ENV.COMPANY_NEWS_LOOKBACK_DAYS,
                globalNewsLookbackDays: ENV.GLOBAL_NEWS_LOOKBACK_DAYS,
                googleNewsMaxPages: ENV.GOOGLE_NEWS_MAX_PAGES,
            },
            dataFormats: {
                stock: ENV.DATA_FORMAT_STOCK as "json" | "csv",
                indicator: ENV.DATA_FORMAT_INDICATOR as "json" | "csv",
                news: "json",
                fundamentals: "json",
            },
            cacheSettings: {
                usePhaseSeparation: ENV.CACHE_USE_PHASE_SEPARATION,
                apiCacheExpiryMs: ENV.API_CACHE_EXPIRY_MS,
            },
            serverSettings: {
                alphaApiBaseUrl: ENV.ALPHA_API_BASE_URL,
            },
        };

        // === 儲存配置 ===
        const config = new AppConfig(newConfig);
        await config.save();

        console.log("✅ AppConfig 初始化成功!");
        console.log(`   配置 ID: ${config._id}`);
        console.log(`   LLM API Keys: ${llmKeys.length} 個`);
        console.log(`   Data API Keys: ${dataKeys.length} 個`);
        console.log(`   版本: ${config.version}`);

        console.log("\n📋 配置摘要:");
        console.log(`   - LLM Role Defaults: Quick (temp=${config.llmRoleDefaults.quick.temperature}), Deep (temp=${config.llmRoleDefaults.deep.temperature})`);
        console.log(`   - Virtual Modes: ${Object.values(config.virtualModes).filter(Boolean).length}/${Object.keys(config.virtualModes).length} 啟用`);
        console.log(`   - Cache Phase Separation: ${config.cacheSettings.usePhaseSeparation ? "啟用" : "停用"}`);

        console.log("\n💡 下一步:");
        console.log("   1. 執行 npm run config:verify 驗證配置");
        console.log("   2. 在管理介面中檢查和調整 API Keys");
        console.log("   3. 根據需要調整 Virtual Modes 和 Analysis Parameters");
    } catch (error: any) {
        console.error("\n❌ 初始化失敗:", error.message);

        if (error.code === "ECONNREFUSED") {
            console.log("\n💡 無法連接到 MongoDB:");
            console.log("   1. 檢查 MongoDB 是否正在運行");
            console.log("   2. 檢查 MONGODB_URI 環境變數是否正確");
        } else if (error.name === "ValidationError") {
            console.log("\n💡 配置驗證失敗:");
            console.log("   請檢查環境變數是否符合要求");
            console.log("   錯誤詳情:", error.message);
        }

        process.exit(1);
    } finally {
        await mongoose.disconnect();
        console.log("\n🔌 MongoDB 連接已關閉");
    }
}

// 執行初始化
initAppConfig();
