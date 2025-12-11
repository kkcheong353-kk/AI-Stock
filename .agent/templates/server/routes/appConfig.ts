import { Router, Request, Response, NextFunction } from "express";
import { AppConfigService } from "@/services/config/AppConfigService";
import { authenticate, requireRole } from "@/middlewares/authMiddleware";

const router = Router();

// Middleware: Require Admin Role for all AppConfig routes
router.use(authenticate);
router.use(requireRole(["admin"]));

/**
 * GET /api/app-config
 * Get full system configuration
 */
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const config = await AppConfigService.getConfig();
        res.json({ success: true, data: config });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config
 * General update for app configuration
 */
router.put("/", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const updates = req.body;

        // Security check: Prevent overwriting critical fields if necessary
        // delete updates._id;

        const config = await AppConfigService.updateConfig(updates);
        res.json({ success: true, message: "Configuration updated", data: config });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config/system
 * Specific endpoint for system settings
 */
router.put("/system", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const updates = req.body; // { maintenanceMode: true, ... }
        const config = await AppConfigService.getConfig();

        const newSystem = { ...config.system, ...updates };

        await AppConfigService.updateConfig({ system: newSystem });
        res.json({ success: true, message: "System settings updated" });
    } catch (error) {
        next(error);
    }
});

export default router;
