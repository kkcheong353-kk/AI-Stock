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
     * Supports partial updates via $set
     */
    static async updateUserConfig(userId: string, updates: Partial<IUserConfig>): Promise<IUserConfig | null> {
        const config = await UserConfig.findOneAndUpdate({ userId }, { $set: updates }, { new: true, upsert: true });
        return config;
    }

    /**
     * Create default user configuration
     * Customize this method to set initial values for your specific application
     */
    static async createDefaultUserConfig(userId: string): Promise<IUserConfig> {
        const defaultConfig = new UserConfig({
            userId: new mongoose.Types.ObjectId(userId),
            // Default Privacy Settings
            privacy: {
                isPublicProfile: false,
                showOnlineStatus: true,
            },
            // Default Notification Settings
            notifications: {
                email: true,
                push: true,
                marketingEmails: false,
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
