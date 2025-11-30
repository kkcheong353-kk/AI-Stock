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
 * PUT /api/user-config/preferences
 * Update UI Preferences
 */
router.put("/preferences", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const updates = req.body;
        const config = await UserConfigService.getUserConfig(req.user.userId);

        config.preferences = { ...config.preferences, ...updates };
        await config.save();

        res.json({ success: true, message: "Preferences updated", data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/user-config/notifications
 * Update Notification Settings
 */
router.put("/notifications", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const updates = req.body;
        const config = await UserConfigService.getUserConfig(req.user.userId);

        config.notifications = { ...config.notifications, ...updates };
        await config.save();

        res.json({ success: true, message: "Notification settings updated", data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/user-config/data-settings
 * Update Data Settings
 */
router.put("/data-settings", async (req: Request, res: Response) => {
    try {
        if (!req.user) return res.status(401).json({ success: false, error: "Unauthorized" });

        const updates = req.body;
        const config = await UserConfigService.getUserConfig(req.user.userId);

        config.dataSettings = { ...config.dataSettings, ...updates };
        await config.save();

        res.json({ success: true, message: "Data settings updated", data: config });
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
