import { UserConfig, IUserConfig } from "@/models/UserConfig";
import mongoose from "mongoose";

export class UserConfigService {
    /**
     * Get user configuration
     */
    static async getUserConfig(userId: string): Promise<IUserConfig> {
        let config: IUserConfig | null = await UserConfig.findOne({ userId });

        if (!config) {
            config = await this.createDefaultUserConfig(userId);
        }

        return config as IUserConfig;
    }

    /**
     * Update user configuration
     */
    static async updateUserConfig(userId: string, updates: Partial<IUserConfig>): Promise<IUserConfig | null> {
        const config = await UserConfig.findOneAndUpdate({ userId }, { $set: updates }, { new: true, upsert: true });
        return config;
    }

    /**
     * Create default user configuration
     */
    static async createDefaultUserConfig(userId: string): Promise<IUserConfig> {
        const defaultConfig = new UserConfig({
            userId: new mongoose.Types.ObjectId(userId),
            preferences: {
                theme: "light",
                language: "zh-TW",
            },
            analysisPreferences: {
                defaultMarket: "US",
                autoExport: false,
            },
            notifications: {
                analysisComplete: true,
                errors: true,
                updates: false,
            },
            dataSettings: {
                retentionDays: 30,
                enableCache: true,
            },
        });

        return await defaultConfig.save();
    }

    /**
     * Reset user configuration to defaults
     */
    static async resetUserConfig(userId: string): Promise<IUserConfig> {
        await UserConfig.deleteOne({ userId });
        return await this.createDefaultUserConfig(userId);
    }
}
