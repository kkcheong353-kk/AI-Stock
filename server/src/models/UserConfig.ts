import mongoose, { Schema, Document } from "mongoose";

export interface IUserConfig extends Document {
    userId: mongoose.Types.ObjectId;

    // Analysis Preferences
    analysisPreferences: {
        defaultMarket: "US" | "HK" | "TW";
        autoExport: boolean;
    };

    // Notifications
    notifications: {
        email: boolean;
        browser: boolean;
        analysisComplete: boolean;
        errors: boolean;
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
        analysisPreferences: {
            defaultMarket: { type: String, enum: ["US", "HK", "TW"], default: "US" },
            autoExport: { type: Boolean, default: false },
        },
        notifications: {
            email: { type: Boolean, default: true },
            browser: { type: Boolean, default: true },
            analysisComplete: { type: Boolean, default: true },
            errors: { type: Boolean, default: true },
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
