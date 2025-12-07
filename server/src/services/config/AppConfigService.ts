import { AppConfig, IAppConfig } from "@/models/AppConfig";
import { ENV } from "@/config/env";

export class AppConfigService {
    private static cache: IAppConfig | null = null;
    private static cacheTimestamp: number = 0;
    private static readonly CACHE_TTL = 60000; // 1 minute

    /**
     * Get system configuration (with default values filled)
     */
    static async getConfig(): Promise<IAppConfig> {
        const now = Date.now();
        if (this.cache && now - this.cacheTimestamp < this.CACHE_TTL) {
            return this.cache;
        }

        let config: IAppConfig | null = await AppConfig.findOne();

        // If not exists, create default config
        if (!config) {
            config = await this.createDefaultConfig();
        }

        // Fill missing defaults (for backward compatibility)
        const fullConfig = this.fillDefaults(config as IAppConfig);

        // Update cache
        this.cache = fullConfig;
        this.cacheTimestamp = now;

        return fullConfig;
    }

    /**
     * Update configuration
     */
    static async updateConfig(updates: Partial<IAppConfig>): Promise<IAppConfig | null> {
        const config = await AppConfig.findOneAndUpdate({}, { $set: updates }, { new: true, upsert: true });

        // Invalidate cache
        this.cache = null;

        return config;
    }

    /**
     * Create default configuration
     */
    static async createDefaultConfig(): Promise<IAppConfig> {
        const defaultConfig = new AppConfig({
            version: 1,
            apiKeys: {
                llm: [],
                data: [],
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
                market: true,
                news: true,
                fundamentals: true,
                bull: true,
                bear: true,
                researchManager: true,
                trader: true,
                risky: true,
                safe: true,
                neutral: true,
                riskJudge: true,
            },
            analysisParams: {
                maxDebateRounds: 1,
                maxRiskDebateRounds: 1,
                marketDataLookbackMonths: 3,
                companyNewsLookbackDays: 7,
                globalNewsLookbackDays: 7,
                googleNewsMaxPages: 5,
            },
            dataFormats: {
                stock: "csv",
                indicator: "csv",
                news: "json",
                fundamentals: "json",
            },
            cacheSettings: {
                usePhaseSeparation: false,
                apiCacheExpiryMs: 300000,
            },
            serverSettings: {
                alphaApiBaseUrl: "https://www.alphavantage.co/query",
            },
        });

        // Try to populate from ENV if available (migration helper)
        if (ENV.GOOGLE_GENAI_API_KEY) {
            defaultConfig.apiKeys.llm.push({
                key: ENV.GOOGLE_GENAI_API_KEY,
                provider: "google",
                model: "gemini-2.0-flash-exp", // Default model
                roles: ["quick", "deep"],
                llmConfig: {}, // Use defaults
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "Imported from ENV",
            });
        }

        if (ENV.ALPHA_VANTAGE_API_KEY) {
            defaultConfig.apiKeys.data.push({
                key: ENV.ALPHA_VANTAGE_API_KEY,
                provider: "alphaVantage",
                isActive: true,
                usageCount: 0,
                errorCount: 0,
                notes: "Imported from ENV",
            });
        }

        return await defaultConfig.save();
    }

    /**
     * Fill default values for missing fields
     */
    private static fillDefaults(config: IAppConfig): IAppConfig {
        // This is a simple implementation. In a real scenario, you might want to deep merge with defaults.
        // For now, Mongoose defaults handle most of this, but if we add new fields to schema later,
        // we might need logic here to ensure they are present in the returned object even if not in DB.
        return config;
    }

    /**
     * Reset to default configuration
     */
    static async resetToDefaults(): Promise<IAppConfig> {
        await AppConfig.deleteMany({});
        return await this.createDefaultConfig();
    }
}
