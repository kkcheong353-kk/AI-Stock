import { AppConfig, IAppConfig } from "@/models/AppConfig";

export class AppConfigService {
    private static cache: IAppConfig | null = null;
    private static cacheTimestamp: number = 0;
    private static readonly CACHE_TTL = 60000; // 1 minute Cache

    /**
     * Get system configuration (Singleton pattern)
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

        // Update cache
        this.cache = config;
        this.cacheTimestamp = now;

        return config;
    }

    /**
     * Update configuration
     */
    static async updateConfig(updates: Partial<IAppConfig>): Promise<IAppConfig | null> {
        // Use $set to support partial updates of both schema and non-schema fields
        const config = await AppConfig.findOneAndUpdate({}, { $set: updates }, { new: true, upsert: true });

        // Invalidate cache
        this.cache = null;

        return config;
    }

    /**
     * Create default configuration
     */
    static async createDefaultConfig(): Promise<IAppConfig> {
        // Customize this method to initialize your project specific settings
        const defaultConfig = new AppConfig({
            system: {
                maintenanceMode: false,
                minClientVersion: "1.0.0",
            },
        });

        return await defaultConfig.save();
    }
}
