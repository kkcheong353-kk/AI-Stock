import { Request, Response, NextFunction } from "express";

export const validateRegister = (req: Request, res: Response, next: NextFunction) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({
            success: false,
            error: "Please provide username, email and password",
        });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({
            success: false,
            error: "Please provide a valid email address",
        });
    }

    // Password strength validation
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 number
    const passwordRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({
            success: false,
            error: "Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number",
        });
    }

    next();
};

export const validateLogin = (req: Request, res: Response, next: NextFunction) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            error: "Please provide username and password",
        });
    }

    next();
};

export const validateEmail = (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({
            success: false,
            error: "Please provide an email address",
        });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({
            success: false,
            error: "Please provide a valid email address",
        });
    }

    next();
};

export const validatePasswordReset = (req: Request, res: Response, next: NextFunction) => {
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
        return res.status(400).json({
            success: false,
            error: "Please provide password and confirm password",
        });
    }

    if (password !== confirmPassword) {
        return res.status(400).json({
            success: false,
            error: "Passwords do not match",
        });
    }

    const passwordRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({
            success: false,
            error: "Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number",
        });
    }

    next();
};
