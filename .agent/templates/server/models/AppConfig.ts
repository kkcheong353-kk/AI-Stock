import mongoose, { Schema, Document } from "mongoose";

// Interface matches IAppConfig
export interface IAppConfig extends Document {
    system: {
        maintenanceMode: boolean;
        minClientVersion: string;
        announcement?: string;
    };
    updatedAt: Date;
}

const AppConfigSchema = new Schema(
    {
        system: {
            maintenanceMode: { type: Boolean, default: false },
            minClientVersion: { type: String, default: "1.0.0" },
            announcement: { type: String },
        },
    },
    {
        timestamps: true,
        // Ensure strictly one config document
        capped: { size: 1024 * 1024, max: 1 },
        strict: false, // Allow saving extra fields not defined in schema (for easy extension)
    }
);

export const AppConfig = mongoose.model<IAppConfig>("AppConfig", AppConfigSchema);
