import { Router, Request, Response } from "express";
import { UserConfigService } from "@/services/config/UserConfigService";
import { authenticate } from "@/middlewares/authMiddleware";

const router = Router();

// Middleware: Require Authentication for all UserConfig routes
router.use(authenticate);

/**
 * GET /api/user-config
 * Get user configuration
 */
router.get("/", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const config = await UserConfigService.getUserConfig(req.user.userId);
        res.json({ success: true, data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/user-config
 * General update for user configuration
 * Send any part of the config object to update it
 */
router.put("/", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const updates = req.body;
        const config = await UserConfigService.updateUserConfig(req.user.userId, updates);

        res.json({ success: true, message: "Configuration updated", data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/user-config/notifications
 * Specific endpoint for updating notifications (Example)
 */
router.put("/notifications", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const updates = req.body;
        // Dot notation update for nested object
        const updateQuery: any = {};
        for (const [key, value] of Object.entries(updates)) {
            updateQuery[`notifications.${key}`] = value;
        }

        const config = await UserConfigService.updateUserConfig(req.user.userId, updateQuery);

        res.json({ success: true, message: "Notification settings updated", data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/user-config/reset
 * Reset to defaults
 */
router.post("/reset", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const config = await UserConfigService.resetUserConfig(req.user.userId);
        res.json({ success: true, message: "User configuration reset to defaults", data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

export default router;
