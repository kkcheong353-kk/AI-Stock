import { AppConfig } from "@/models/AppConfig";

export class ApiKeyManager {
    /**
     * Get the next available API Key (Round-robin + Health Check)
     */
    static async getNextApiKey(provider: "google" | "alphaVantage"): Promise<string> {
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
        await this.incrementUsage(provider, selectedKey.key);

        return selectedKey.key;
    }

    /**
     * Record API Key usage
     */
    static async incrementUsage(provider: string, key: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}.key`]: key,
            },
            {
                $inc: { [`apiKeys.${provider}.$.usageCount`]: 1 },
                $set: { [`apiKeys.${provider}.$.lastUsedAt`]: new Date() },
            }
        );
    }

    /**
     * Record API Key error
     */
    static async recordError(provider: "google" | "alphaVantage", key: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}.key`]: key,
            },
            {
                $inc: { [`apiKeys.${provider}.$.errorCount`]: 1 },
            }
        );

        // Auto-deactivate if too many errors
        const config = await AppConfig.findOne();
        const keyConfig = config?.apiKeys[provider].find((k) => k.key === key);

        if (keyConfig && keyConfig.errorCount >= 5) {
            await this.deactivateKey(provider, key);
            console.warn(`⚠️ API Key auto-deactivated due to errors: ${provider} - ${key.substring(0, 4)}...`);
        }
    }

    /**
     * Deactivate API Key
     */
    static async deactivateKey(provider: string, key: string): Promise<void> {
        await AppConfig.updateOne(
            {
                [`apiKeys.${provider}.key`]: key,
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
}
