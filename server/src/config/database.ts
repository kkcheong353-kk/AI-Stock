import mongoose from "mongoose";
import { ENV } from "./env";

export const connectDatabase = async (): Promise<void> => {
    try {
        await mongoose.connect(ENV.MONGODB_URI, {
            // Mongoose 6+ doesn't need these options, but keeping for compatibility
        });
        console.log("📊 Connected to MongoDB");
    } catch (error) {
        console.error("❌ MongoDB connection error:", error);
        throw new Error(`Failed to connect to MongoDB: ${error}`);
    }
};