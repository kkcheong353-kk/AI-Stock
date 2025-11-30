import mongoose, { Schema, Document } from "mongoose";

export interface IUserConfig extends Document {
    userId: mongoose.Types.ObjectId;

    // UI Preferences
    preferences: {
        theme: "light" | "dark" | "auto";
        language: "zh-TW" | "en-US";
    };

    // Analysis Preferences
    analysisPreferences: {
        defaultMarket: "US" | "HK" | "TW";
        autoExport: boolean;
    };

    // Notifications
    notifications: {
        analysisComplete: boolean;
        errors: boolean;
        updates: boolean;
    };

    // Data Settings
    dataSettings: {
        retentionDays: number;
        enableCache: boolean;
    };

    createdAt: Date;
    updatedAt: Date;
}

const UserConfigSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
        preferences: {
            theme: { type: String, enum: ["light", "dark", "auto"], default: "light" },
            language: { type: String, enum: ["zh-TW", "en-US"], default: "zh-TW" },
        },
        analysisPreferences: {
            defaultMarket: { type: String, enum: ["US", "HK", "TW"], default: "US" },
            autoExport: { type: Boolean, default: false },
        },
        notifications: {
            analysisComplete: { type: Boolean, default: true },
            errors: { type: Boolean, default: true },
            updates: { type: Boolean, default: false },
        },
        dataSettings: {
            retentionDays: { type: Number, default: 30, min: 1, max: 365 },
            enableCache: { type: Boolean, default: true },
        },
    },
    {
        timestamps: true,
    }
);

export const UserConfig = mongoose.model<IUserConfig>("UserConfig", UserConfigSchema);
