/**
 * 資料遷移腳本: API Key 架構重構 (Legacy -> Multi-Provider)
 *
 * 背景:
 * - 原本系統使用硬編碼的 `google` 與 `alphaVantage` 欄位儲存 API Key
 * - 新架構改為 `apiKeys.llm` (支援多模型/角色) 與 `apiKeys.data` (支援多數據源) 陣列結構
 * - 此腳本用於將舊格式的 API Key 遷移至新結構，並設定預設的 LLM 角色與模型參數
 *
 * 使用方式:
 * npx ts-node --transpile-only scripts/migrate-api-keys.ts
 */

import mongoose, { Schema } from "mongoose";
import * as dotenv from "dotenv";
import path from "path";

// Load env explicitly
const envPath = path.resolve(__dirname, "../.env");
console.log(`Loading .env from ${envPath}`);
dotenv.config({ path: envPath });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/tradingagent";

// Define minimal interfaces locally
interface ILLMApiKeyConfig {
    _id?: mongoose.Types.ObjectId;
    key: string;
    provider: "google" | "deepseek" | "openai" | "anthropic";
    model: string;
    llmConfig?: {
        temperature?: number;
        maxOutputTokens?: number;
    };
    roles: ("quick" | "deep")[];
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number;
    notes?: string;
}

interface IDataApiKeyConfig {
    _id?: mongoose.Types.ObjectId;
    key: string;
    provider: "alphaVantage" | "yahooFinance";
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: Date;
    lastResetAt?: Date;
    errorCount: number;
    notes?: string;
}

// Connect to MongoDB
async function connectDB() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log("✅ MongoDB Connected");
    } catch (error) {
        console.error("❌ MongoDB Connection Failed", error);
        process.exit(1);
    }
}

async function migrate() {
    await connectDB();

    try {
        console.log("🚀 Starting migration...");

        // Access raw collection to avoid Schema definitions
        if (!mongoose.connection.db) {
            throw new Error("Database connection not established");
        }
        const collection = mongoose.connection.db.collection("appconfigs");
        const rawConfig = await collection.findOne({});

        if (!rawConfig) {
            console.log("⚠️ No AppConfig found. Skipping migration.");
            process.exit(0);
        }

        console.log("📦 Found raw config. Checking for legacy keys...");

        const oldGoogleKeys = (rawConfig.apiKeys as any)?.google || [];
        const oldAlphaKeys = (rawConfig.apiKeys as any)?.alphaVantage || [];

        if ((rawConfig.apiKeys as any)?.llm && (rawConfig.apiKeys as any)?.llm.length > 0) {
            console.log("ℹ️ LLM keys already exist. Assuming migration handled or not needed.");
            // Proceed anyway to ensure data integrity if needed, or just exit.
            // Let's exit to be safe, assuming if llm keys exist, we are good.
            // UNLESS google keys also exist and we want to purge them?
            // Let's continue to purging logic at the end.
        }

        const newLLMKeys: ILLMApiKeyConfig[] = [];
        const newDataKeys: IDataApiKeyConfig[] = [];

        // Migrate Google Keys -> LLM Keys
        console.log(`Processing ${oldGoogleKeys.length} Google keys...`);
        for (const k of oldGoogleKeys) {
            // Check if this key already exists in newLLMKeys (deduplication)
            const exists = newLLMKeys.some((nk) => nk.key === k.key);
            if (exists) continue;

            newLLMKeys.push({
                _id: k._id,
                key: k.key,
                provider: "google",
                model: "gemini-2.0-flash-exp",
                roles: ["quick", "deep"],
                llmConfig: {},
                isActive: k.isActive ?? true,
                usageCount: k.usageCount ?? 0,
                dailyLimit: k.dailyLimit,
                lastUsedAt: k.lastUsedAt,
                lastResetAt: k.lastResetAt,
                errorCount: k.errorCount ?? 0,
                notes: k.notes || "Migrated from legacy google key",
            });
        }

        // Migrate Alpha Vantage Keys -> Data Keys
        console.log(`Processing ${oldAlphaKeys.length} Alpha Vantage keys...`);
        for (const k of oldAlphaKeys) {
            const exists = newDataKeys.some((nk) => nk.key === k.key);
            if (exists) continue;

            newDataKeys.push({
                _id: k._id,
                key: k.key,
                provider: "alphaVantage",
                isActive: k.isActive ?? true,
                usageCount: k.usageCount ?? 0,
                dailyLimit: k.dailyLimit,
                lastUsedAt: k.lastUsedAt,
                lastResetAt: k.lastResetAt,
                errorCount: k.errorCount ?? 0,
                notes: k.notes || "Migrated from legacy alphaVantage key",
            });
        }

        const llmRoleDefaults = {
            quick: { temperature: 0.3, maxOutputTokens: 8192 },
            deep: { temperature: 0.7, maxOutputTokens: 8192 },
        };

        // Update document
        // We use updateOne on the collection directly
        await collection.updateOne({ _id: rawConfig._id }, {
            $set: {
                "apiKeys.llm": newLLMKeys,
                "apiKeys.data": newDataKeys,
                llmRoleDefaults: llmRoleDefaults,
            },
            $unset: {
                "apiKeys.google": "",
                "apiKeys.alphaVantage": "",
            },
        } as any);

        console.log("✅ Migration completed successfully.");
        console.log(`Summary: ${newLLMKeys.length} LLM keys, ${newDataKeys.length} Data keys.`);
    } catch (error) {
        console.error("❌ Migration failed", error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

migrate();
