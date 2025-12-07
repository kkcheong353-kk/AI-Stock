import { AppConfig } from "@/models/AppConfig";

export class ApiKeyManager {
    /**
     * Get the next available API Key (Round-robin + Health Check)
     */
    static async getNextApiKey(provider: "google" | "alphaVantage"): Promise<{ key: string; keyId: string }> {
        const config = await AppConfig.findOne();

        if (!config) {
            throw new Error("AppConfig not found");
        }

        const keys = config.apiKeys[provider];

        if (!keys || keys.length === 0) {
            throw new Error(`No API keys configured for ${provider}`);
        }

        // Filter available keys
        const availableKeys = keys.filter(
            (k) =>
                k.isActive &&
                k.errorCount < 5 && // Error count limit
                (!k.dailyLimit || k.usageCount < k.dailyLimit) // Daily limit check
        );

        if (availableKeys.length === 0) {
            throw new Error(`No available API keys for ${provider}`);
        }

        // Round-robin: Select the key with the least usage
        const selectedKey = availableKeys.sort((a, b) => a.usageCount - b.usageCount)[0];

        // Update usage count
        await this.incrementUsage(provider, (selectedKey as any)._id.toString());

        return { key: selectedKey.key, keyId: (selectedKey as any)._id?.toString() || "unknown" };
    }

    /**
     * Record API Key usage
     */
    static async incrementUsage(provider: string, keyId: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}._id`]: keyId,
            },
            {
                $inc: { [`apiKeys.${provider}.$.usageCount`]: 1 },
                $set: { [`apiKeys.${provider}.$.lastUsedAt`]: new Date() },
            }
        );
    }

    /**
     * Record API Key error (Legacy/Internal use)
     */
    static async recordError(provider: "google" | "alphaVantage", keyId: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}._id`]: keyId,
            },
            {
                $inc: { [`apiKeys.${provider}.$.errorCount`]: 1 },
            }
        );

        // Auto-deactivate if too many errors
        const config = await AppConfig.findOne();
        // We need to find by ID now
        // Assuming config is loaded, we can use the ID string to find the key config
        // But AppConfig Mongoose document structure might make finding by subdoc ID tricky without full scan or aggregation
        // Simpler to just filter in memory since apiKeys array is small
        const keys = config?.apiKeys[provider] || [];
        const keyConfig = keys.find((k: any) => k._id.toString() === keyId);

        if (keyConfig && keyConfig.errorCount >= 5) {
            await this.deactivateKey(provider, keyId);
            console.warn(`⚠️ API Key auto-deactivated due to errors: ${provider} - ${keyId}`);
        }
    }

    /**
     * Report an API Key as invalid (e.g. 403/400 errors)
     * This will immediately deactivate the key to prevent further failures.
     */
    static async reportInvalidKey(provider: "google" | "alphaVantage", keyId: string): Promise<void> {
        console.warn(`⚠️ Reporting API Key as invalid: ${provider} - ${keyId}`);

        // Deactivate immediately
        await this.deactivateKey(provider, keyId);

        // Also record as an error
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}._id`]: keyId,
            },
            {
                $inc: { [`apiKeys.${provider}.$.errorCount`]: 1 },
            }
        );
    }

    /**
     * Deactivate API Key
     */
    static async deactivateKey(provider: string, keyId: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}._id`]: keyId,
            },
            {
                $set: { [`apiKeys.${provider}.$.isActive`]: false },
            }
        );
    }

    /**
     * Reset daily usage counts (To be called by Cron Job)
     */
    static async resetDailyUsage(): Promise<void> {
        await AppConfig.updateMany(
            {},
            {
                $set: {
                    "apiKeys.google.$[].usageCount": 0,
                    "apiKeys.google.$[].lastResetAt": new Date(),
                    "apiKeys.alphaVantage.$[].usageCount": 0,
                    "apiKeys.alphaVantage.$[].lastResetAt": new Date(),
                },
            }
        );
    }
    /**
     * Get the count of active API keys for a provider
     */
    static async getKeyCount(provider: "google" | "alphaVantage"): Promise<number> {
        const config = await AppConfig.findOne();
        if (!config?.apiKeys?.[provider]) return 0;

        // Count only active keys
        return config.apiKeys[provider].filter((k) => k.isActive).length;
    }
}
