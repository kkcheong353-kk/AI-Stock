import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export interface IUser extends Document {
    username: string;
    email: string;
    password?: string;
    displayName?: string;
    role: "admin" | "user";
    tel?: string;
    isEmailVerified: boolean;
    emailVerificationToken?: string;
    emailVerificationExpires?: Date;
    passwordResetToken?: string;
    passwordResetExpires?: Date;
    createdAt: Date;
    updatedAt: Date;

    comparePassword(candidatePassword: string): Promise<boolean>;
    generateEmailVerificationToken(): string;
    generatePasswordResetToken(): string;
}

const UserSchema: Schema = new Schema(
    {
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        password: { type: String, required: true },
        displayName: { type: String },
        role: { type: String, enum: ["admin", "user"], default: "user" },
        tel: { type: String },
        isEmailVerified: { type: Boolean, default: false },
        emailVerificationToken: { type: String },
        emailVerificationExpires: { type: Date },
        passwordResetToken: { type: String },
        passwordResetExpires: { type: Date },
    },
    {
        timestamps: true,
    }
);

// Pre-save hook to hash password
UserSchema.pre<IUser>("save", async function (next) {
    if (!this.isModified("password")) return next();

    try {
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password!, salt);
        next();
    } catch (error: any) {
        next(error);
    }
});

// Method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
    return bcrypt.compare(candidatePassword, this.password!);
};

// Method to generate email verification token
UserSchema.methods.generateEmailVerificationToken = function (): string {
    const token = crypto.randomBytes(32).toString("hex");
    this.emailVerificationToken = crypto.createHash("sha256").update(token).digest("hex");

    // Token expires in 1 hour
    this.emailVerificationExpires = new Date(Date.now() + 60 * 60 * 1000);

    return token;
};

// Method to generate password reset token
UserSchema.methods.generatePasswordResetToken = function (): string {
    const token = crypto.randomBytes(32).toString("hex");
    this.passwordResetToken = crypto.createHash("sha256").update(token).digest("hex");

    // Token expires in 30 minutes
    this.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);

    return token;
};

export const User = mongoose.model<IUser>("User", UserSchema);
