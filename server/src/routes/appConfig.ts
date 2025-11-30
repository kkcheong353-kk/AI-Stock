import { Router, Request, Response } from "express";
import { AppConfigService } from "@/services/config/AppConfigService";
import { ApiKeyManager } from "@/services/config/ApiKeyManager";
import { authenticate, requireRole } from "@/middlewares/authMiddleware";

const router = Router();

// Middleware: Require Admin Role for all AppConfig routes
router.use(authenticate);
router.use(requireRole(["admin"]));

/**
 * GET /api/app-config
 * Get full system configuration
 */
router.get("/", async (req: Request, res: Response) => {
    try {
        const config = await AppConfigService.getConfig();
        res.json({ success: true, data: config });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * GET /api/app-config/api-keys
 * Get API Keys status (masked)
 */
router.get("/api-keys", async (req: Request, res: Response) => {
    try {
        const config = await AppConfigService.getConfig();

        const maskKey = (key: string) => {
            if (key.length <= 8) return "****";
            return `${key.substring(0, 4)}****${key.substring(key.length - 4)}`;
        };

        const googleKeys = config.apiKeys.google.map((k: any) => ({ ...(k.toObject ? k.toObject() : k), key: maskKey(k.key) }));
        const alphaKeys = config.apiKeys.alphaVantage.map((k: any) => ({ ...(k.toObject ? k.toObject() : k), key: maskKey(k.key) }));

        res.json({
            success: true,
            data: {
                google: googleKeys,
                alphaVantage: alphaKeys,
            },
        });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/app-config/api-keys
 * Add new API Key
 */
router.post("/api-keys", async (req: Request, res: Response) => {
    try {
        const { provider, key, dailyLimit, notes } = req.body;

        if (!["google", "alphaVantage"].includes(provider)) {
            return res.status(400).json({ success: false, error: "Invalid provider" });
        }

        if (!key) {
            return res.status(400).json({ success: false, error: "Key is required" });
        }

        const config = await AppConfigService.getConfig();

        // Check duplicate
        const exists = config.apiKeys[provider as "google" | "alphaVantage"].some((k) => k.key === key);
        if (exists) {
            return res.status(400).json({ success: false, error: "API Key already exists" });
        }

        const newKey = {
            key,
            provider,
            isActive: true,
            usageCount: 0,
            errorCount: 0,
            dailyLimit: dailyLimit || undefined,
            notes,
            lastResetAt: new Date(),
        };

        await AppConfigService.updateConfig({
            [`apiKeys.${provider}`]: [...config.apiKeys[provider as "google" | "alphaVantage"], newKey],
        } as any);

        res.json({ success: true, message: "API Key added successfully" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/app-config/api-keys
 * Update API Key status (activate/deactivate) or properties
 */
router.put("/api-keys", async (req: Request, res: Response) => {
    try {
        const { provider, key, isActive, dailyLimit, notes } = req.body;

        if (!["google", "alphaVantage"].includes(provider)) {
            return res.status(400).json({ success: false, error: "Invalid provider" });
        }

        if (!key) {
            return res.status(400).json({ success: false, error: "Key is required" });
        }

        const config = await AppConfigService.getConfig();
        const keys = config.apiKeys[provider as "google" | "alphaVantage"];
        const targetKey = keys.find((k) => k.key === key);

        if (!targetKey) {
            return res.status(404).json({ success: false, error: "API Key not found" });
        }

        // Update fields
        if (isActive !== undefined) targetKey.isActive = isActive;
        if (dailyLimit !== undefined) targetKey.dailyLimit = dailyLimit;
        if (notes !== undefined) targetKey.notes = notes;

        // Reset error count if re-activating
        if (isActive === true) {
            targetKey.errorCount = 0;
        }

        await config.save();

        res.json({ success: true, message: "API Key updated successfully" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * DELETE /api/app-config/api-keys
 * Remove API Key
 */
router.delete("/api-keys", async (req: Request, res: Response) => {
    try {
        const { provider, key } = req.body;

        if (!["google", "alphaVantage"].includes(provider)) {
            return res.status(400).json({ success: false, error: "Invalid provider" });
        }

        if (!key) {
            return res.status(400).json({ success: false, error: "Key is required" });
        }

        const config = await AppConfigService.getConfig();
        const keys = config.apiKeys[provider as "google" | "alphaVantage"];
        const idx = keys.findIndex((k) => k.key === key);

        if (idx === -1) {
            return res.status(404).json({ success: false, error: "API Key not found" });
        }

        keys.splice(idx, 1);
        await config.save();

        res.json({ success: true, message: "API Key removed successfully" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/app-config/virtual-modes
 * Update Virtual Modes
 */
router.put("/virtual-modes", async (req: Request, res: Response) => {
    try {
        const updates = req.body;
        await AppConfigService.updateConfig({ virtualModes: updates });
        res.json({ success: true, message: "Virtual Modes updated" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/app-config/analysis-params
 * Update Analysis Parameters
 */
router.put("/analysis-params", async (req: Request, res: Response) => {
    try {
        const updates = req.body;
        await AppConfigService.updateConfig({ analysisParams: updates });
        res.json({ success: true, message: "Analysis Parameters updated" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/app-config/data-formats
 * Update Data Formats
 */
router.put("/data-formats", async (req: Request, res: Response) => {
    try {
        const updates = req.body;
        await AppConfigService.updateConfig({ dataFormats: updates });
        res.json({ success: true, message: "Data Formats updated" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/app-config/cache-settings
 * Update Cache Settings
 */
router.put("/cache-settings", async (req: Request, res: Response) => {
    try {
        const updates = req.body;
        await AppConfigService.updateConfig({ cacheSettings: updates });
        res.json({ success: true, message: "Cache Settings updated" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/app-config/reset
 * Reset to defaults
 */
router.post("/reset", async (req: Request, res: Response) => {
    try {
        await AppConfigService.resetToDefaults();
        res.json({ success: true, message: "Configuration reset to defaults" });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

export default router;
