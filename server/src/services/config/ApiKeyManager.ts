import { AppConfig } from "@/models/AppConfig";

export class ApiKeyManager {
    /**
     * Get the next available LLM Key based on Role (Round-robin + Health Check)
     */
    static async getNextLLMKey(role: "quick" | "deep"): Promise<{
        key: string;
        keyId: string;
        provider: string;
        model: string;
        temperature: number;
        maxOutputTokens: number;
    }> {
        const config = await AppConfig.findOne();
        if (!config) throw new Error("AppConfig not found");

        const llmKeys = config.apiKeys.llm;

        // Filter available keys
        const availableKeys = llmKeys.filter((k) => k.roles.includes(role) && k.isActive && k.errorCount < 5 && (!k.dailyLimit || k.usageCount < k.dailyLimit));

        if (availableKeys.length === 0) {
            throw new Error(`No available LLM keys for role: ${role}. Please configure keys in Settings.`);
        }

        // Round-robin: Select the key with the least usage
        const selectedKey = availableKeys.sort((a, b) => a.usageCount - b.usageCount)[0];

        // Update usage count
        await this.incrementUsage("llm", (selectedKey as any)._id.toString());

        // Get Role Defaults
        const roleDefaults = config.llmRoleDefaults[role];

        return {
            key: selectedKey.key,
            keyId: (selectedKey as any)._id.toString(),
            provider: selectedKey.provider,
            model: selectedKey.model,
            // Prioritize key-specific config, fallback to role defaults
            temperature: selectedKey.llmConfig?.temperature ?? roleDefaults.temperature,
            maxOutputTokens: selectedKey.llmConfig?.maxOutputTokens ?? roleDefaults.maxOutputTokens,
        };
    }

    /**
     * Get the next available Data API Key (Round-robin + Health Check)
     */
    static async getNextDataKey(provider: "alphaVantage" | "yahooFinance"): Promise<{ key: string; keyId: string }> {
        const config = await AppConfig.findOne();
        if (!config) throw new Error("AppConfig not found");

        const dataKeys = config.apiKeys.data;

        // Filter available keys
        const availableKeys = dataKeys.filter((k) => k.provider === provider && k.isActive && k.errorCount < 5 && (!k.dailyLimit || k.usageCount < k.dailyLimit));

        if (availableKeys.length === 0) {
            throw new Error(`No available API keys for ${provider}`);
        }

        // Round-robin: Select the key with the least usage
        const selectedKey = availableKeys.sort((a, b) => a.usageCount - b.usageCount)[0];

        // Update usage count
        await this.incrementUsage("data", (selectedKey as any)._id.toString());

        return { key: selectedKey.key, keyId: (selectedKey as any)._id.toString() };
    }

    /**
     * Record API Key usage
     */
    static async incrementUsage(keyType: "llm" | "data", keyId: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${keyType}._id`]: keyId,
            },
            {
                $inc: { [`apiKeys.${keyType}.$.usageCount`]: 1 },
                $set: { [`apiKeys.${keyType}.$.lastUsedAt`]: new Date() },
            }
        );
    }

    /**
     * Record API Key error
     */
    static async recordError(keyType: "llm" | "data", keyId: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${keyType}._id`]: keyId,
            },
            {
                $inc: { [`apiKeys.${keyType}.$.errorCount`]: 1 },
            }
        );

        // Auto-deactivate check
        // We do a lightweight check by pulling the doc again (or we could rely on caller)
        // For simplicity, we'll fetch just the necessary field
        const config = await AppConfig.findOne({ [`apiKeys.${keyType}._id`]: keyId }, { [`apiKeys.${keyType}.$`]: 1 });

        const keyConfig = config?.apiKeys[keyType][0];

        if (keyConfig && keyConfig.errorCount >= 5) {
            await this.deactivateKey(keyType, keyId);
            console.warn(`⚠️ API Key auto-deactivated due to errors: ${keyType} - ${keyId}`);
        }
    }

    /**
     * Report an API Key as invalid
     */
    static async reportInvalidKey(keyType: "llm" | "data", keyId: string): Promise<void> {
        console.warn(`⚠️ Reporting API Key as invalid: ${keyType} - ${keyId}`);

        await this.deactivateKey(keyType, keyId);

        await AppConfig.updateOne(
            {
                [`apiKeys.${keyType}._id`]: keyId,
            },
            {
                $inc: { [`apiKeys.${keyType}.$.errorCount`]: 1 },
            }
        );
    }

    /**
     * Deactivate API Key
     */
    static async deactivateKey(keyType: "llm" | "data", keyId: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${keyType}._id`]: keyId,
            },
            {
                $set: { [`apiKeys.${keyType}.$.isActive`]: false },
            }
        );
    }

    /**
     * Reset daily usage counts
     */
    static async resetDailyUsage(): Promise<void> {
        await AppConfig.updateMany(
            {},
            {
                $set: {
                    "apiKeys.llm.$[].usageCount": 0,
                    "apiKeys.llm.$[].lastResetAt": new Date(),
                    "apiKeys.data.$[].usageCount": 0,
                    "apiKeys.data.$[].lastResetAt": new Date(),
                },
            }
        );
    }

    /**
     * Get Key Count Helper
     */
    static async getKeyCount(keyType: "llm" | "data", roleOrProvider?: string): Promise<number> {
        const config = await AppConfig.findOne();
        if (!config?.apiKeys?.[keyType]) return 0;

        let keys = config.apiKeys[keyType] as any[];

        if (roleOrProvider) {
            if (keyType === "llm") {
                keys = keys.filter((k) => k.roles.includes(roleOrProvider));
            } else {
                keys = keys.filter((k) => k.provider === roleOrProvider);
            }
        }

        return keys.filter((k) => k.isActive).length;
    }
}
