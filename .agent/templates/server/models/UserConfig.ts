import mongoose, { Schema, Document } from "mongoose";

export interface IUserConfig extends Document {
    userId: mongoose.Types.ObjectId;

    privacy: {
        isPublicProfile: boolean;
        showOnlineStatus: boolean;
    };

    notifications: {
        email: boolean;
        push: boolean;
        marketingEmails: boolean;
    };

    createdAt: Date;
    updatedAt: Date;
}

const UserConfigSchema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },

        // Privacy Settings
        privacy: {
            isPublicProfile: { type: Boolean, default: false },
            showOnlineStatus: { type: Boolean, default: true },
        },

        // Notification Channels
        notifications: {
            email: { type: Boolean, default: true },
            push: { type: Boolean, default: true },
            marketingEmails: { type: Boolean, default: false }, // Default opt-out for marketing
        },
    },
    {
        timestamps: true,
        strict: false, // Allow saving fields not defined in schema (useful for flexible configs)
    }
);

export const UserConfig = mongoose.model<IUserConfig>("UserConfig", UserConfigSchema);
