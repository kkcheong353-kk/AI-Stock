import { Router } from "express";
import * as authController from "../controllers/authController";
import { authenticate } from "../middlewares/authMiddleware";
import { validateRegister, validateLogin, validateEmail, validatePasswordReset } from "../middlewares/authValidation";

const router = Router();

// Public routes
router.post("/register", validateRegister, authController.register);
router.post("/login", validateLogin, authController.login);
router.get("/verify-email/:token", authController.verifyEmail);
router.post("/forgot-password", validateEmail, authController.forgotPassword);
router.post("/reset-password/:token", validatePasswordReset, authController.resetPassword);

// Protected routes
router.post("/resend-verification", authenticate, authController.resendVerificationEmail);
router.get("/me", authenticate, authController.getCurrentUser);
router.put("/profile", authenticate, authController.updateProfile);

export default router;
