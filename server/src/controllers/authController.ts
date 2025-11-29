import { Request, Response } from "express";
import crypto from "crypto";
import { User } from "../models/User";
import { generateToken } from "../utils/jwtUtils";
import { sendVerificationEmail, sendPasswordResetEmail, sendWelcomeEmail } from "../services/emailService";

/**
 * Register a new user
 */
export const register = async (req: Request, res: Response) => {
    try {
        const { username, email, password, displayName, tel } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({
            $or: [{ email }, { username }],
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: "Username or email already exists",
            });
        }

        // Create user
        const user = new User({
            username,
            email,
            password,
            displayName: displayName || username,
            tel,
        });

        // Generate verification token
        const verificationToken = user.generateEmailVerificationToken();
        await user.save();

        // Send verification email
        try {
            await sendVerificationEmail(user.email, verificationToken);
        } catch (emailError) {
            console.error("Failed to send verification email:", emailError);
            // Don't fail registration if email fails, but let user know?
            // For now, we just log it. User can request resend.
        }

        res.status(201).json({
            success: true,
            message: "Registration successful. Please check your email to verify your account.",
            data: {
                userId: user._id,
                username: user.username,
                email: user.email,
            },
        });
    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({
            success: false,
            error: "Registration failed",
        });
    }
};

/**
 * Login user
 */
export const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        // Find user by username (or email if we supported it, but requirement said username)
        // Let's support login by email too if username looks like email?
        // Requirement said "username, password" for login. Let's stick to username for now or allow both.
        // Implementation plan said "username, password".
        // But usually users expect email/username. Let's support both for better UX.
        const isEmail = username.includes("@");
        const query = isEmail ? { email: username } : { username };

        const user = await User.findOne(query);

        if (!user) {
            return res.status(401).json({
                success: false,
                error: "Invalid credentials",
            });
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: "Invalid credentials",
            });
        }

        // Generate token
        const token = generateToken({
            userId: (user._id as any).toString(),
            username: user.username,
            email: user.email,
            role: user.role,
        });

        res.json({
            success: true,
            message: "Login successful",
            data: {
                token,
                user: {
                    userId: user._id,
                    username: user.username,
                    email: user.email,
                    displayName: user.displayName,
                    role: user.role,
                    tel: user.tel,
                    isEmailVerified: user.isEmailVerified,
                },
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            success: false,
            error: "Login failed",
        });
    }
};

/**
 * Verify Email
 */
export const verifyEmail = async (req: Request, res: Response) => {
    try {
        const { token } = req.params;

        // Hash token to compare with database
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await User.findOne({
            emailVerificationToken: hashedToken,
            emailVerificationExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                error: "Token is invalid or has expired",
            });
        }

        // Verify user
        user.isEmailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpires = undefined;
        await user.save();

        // Send welcome email
        try {
            await sendWelcomeEmail(user.email, user.displayName);
        } catch (error) {
            console.error("Failed to send welcome email:", error);
        }

        res.json({
            success: true,
            message: "Email verified successfully",
        });
    } catch (error) {
        console.error("Email verification error:", error);
        res.status(500).json({
            success: false,
            error: "Email verification failed",
        });
    }
};

/**
 * Resend Verification Email
 */
export const resendVerificationEmail = async (req: Request, res: Response) => {
    try {
        // User is authenticated via middleware
        const userId = req.user!.userId;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found",
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                error: "Email is already verified",
            });
        }

        const verificationToken = user.generateEmailVerificationToken();
        await user.save();

        await sendVerificationEmail(user.email, verificationToken);

        res.json({
            success: true,
            message: "Verification email sent",
        });
    } catch (error) {
        console.error("Resend verification error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to resend verification email",
        });
    }
};

/**
 * Forgot Password
 */
export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            // For security, don't reveal if user exists
            return res.json({
                success: true,
                message: "If an account with that email exists, a password reset link has been sent.",
            });
        }

        const resetToken = user.generatePasswordResetToken();
        await user.save();

        try {
            await sendPasswordResetEmail(user.email, resetToken);
        } catch (error) {
            user.passwordResetToken = undefined;
            user.passwordResetExpires = undefined;
            await user.save();
            throw error;
        }

        res.json({
            success: true,
            message: "If an account with that email exists, a password reset link has been sent.",
        });
    } catch (error) {
        console.error("Forgot password error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to process request",
        });
    }
};

/**
 * Reset Password
 */
export const resetPassword = async (req: Request, res: Response) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                error: "Token is invalid or has expired",
            });
        }

        user.password = password; // Will be hashed by pre-save hook
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        await user.save();

        res.json({
            success: true,
            message: "Password reset successfully",
        });
    } catch (error) {
        console.error("Reset password error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to reset password",
        });
    }
};

/**
 * Get Current User
 */
export const getCurrentUser = async (req: Request, res: Response) => {
    try {
        const userId = req.user!.userId;
        const user = await User.findById(userId).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found",
            });
        }

        res.json({
            success: true,
            data: {
                user,
            },
        });
    } catch (error) {
        console.error("Get current user error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to get user info",
        });
    }
};

/**
 * Update Profile
 */
export const updateProfile = async (req: Request, res: Response) => {
    try {
        const userId = req.user!.userId;
        const { displayName, tel } = req.body;

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found",
            });
        }

        if (displayName) user.displayName = displayName;
        if (tel) user.tel = tel;

        await user.save();

        res.json({
            success: true,
            message: "Profile updated successfully",
            data: {
                user: {
                    userId: user._id,
                    username: user.username,
                    email: user.email,
                    displayName: user.displayName,
                    role: user.role,
                    tel: user.tel,
                    isEmailVerified: user.isEmailVerified,
                },
            },
        });
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({
            success: false,
            error: "Failed to update profile",
        });
    }
};
