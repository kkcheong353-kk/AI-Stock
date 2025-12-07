import { Router, Request, Response, NextFunction } from "express";
import { AppConfigService } from "@/services/config/AppConfigService";
import { authenticate, requireRole } from "@/middlewares/authMiddleware";
import { BadRequestError, NotFoundError } from "@/utils/errors";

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
 * GET /api/app-config/api-keys
 * Get API Keys status (masked)
 */
router.get("/api-keys", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const config = await AppConfigService.getConfig();

        const maskKey = (key: string) => {
            if (key.length <= 8) return "****";
            return `${key.substring(0, 4)}****${key.substring(key.length - 4)}`;
        };

        const googleKeys = config.apiKeys.google.map((k: any) => ({
            _id: k._id,
            ...(k.toObject ? k.toObject() : k),
            key: maskKey(k.key),
        }));
        const alphaKeys = config.apiKeys.alphaVantage.map((k: any) => ({
            _id: k._id,
            ...(k.toObject ? k.toObject() : k),
            key: maskKey(k.key),
        }));

        res.json({
            success: true,
            data: {
                google: googleKeys,
                alphaVantage: alphaKeys,
            },
        });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/app-config/api-keys
 * Add new API Key
 */
router.post("/api-keys", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { provider, key, dailyLimit, notes } = req.body;

        if (!["google", "alphaVantage"].includes(provider)) {
            throw new BadRequestError("Invalid provider");
        }

        if (!key) {
            throw new BadRequestError("Key is required");
        }

        const config = await AppConfigService.getConfig();

        // Check duplicate
        const exists = config.apiKeys[provider as "google" | "alphaVantage"].some((k) => k.key === key);
        if (exists) {
            throw new BadRequestError("API Key already exists");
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
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config/api-keys
 * Update API Key status (activate/deactivate) or properties
 */
router.put("/api-keys", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { keyId, isActive, dailyLimit, notes } = req.body;

        if (!keyId) {
            throw new BadRequestError("Key ID is required");
        }

        const config = await AppConfigService.getConfig();
        let targetKey: any = null;

        // Search in all providers
        for (const provider of ["google", "alphaVantage"] as const) {
            const key = config.apiKeys[provider].find((k: any) => k._id.toString() === keyId);
            if (key) {
                targetKey = key;
                break;
            }
        }

        if (!targetKey) {
            throw new NotFoundError("API Key not found");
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
    } catch (error) {
        next(error);
    }
});

/**
 * DELETE /api/app-config/api-keys
 * Remove API Key
 */
router.delete("/api-keys", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { keyId } = req.body;

        if (!keyId) {
            throw new BadRequestError("Key ID is required");
        }

        const config = await AppConfigService.getConfig();

        // Attempt to remove from all providers based on ID
        // Note: Using pull on a list of subdocuments works with _id
        config.apiKeys.google.pull({ _id: keyId });
        config.apiKeys.alphaVantage.pull({ _id: keyId });

        await config.save();

        res.json({ success: true, message: "API Key removed successfully" });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config/virtualModes
 * Update Virtual Modes
 */
router.put("/virtualModes", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const updates = req.body;
        const config = await AppConfigService.getConfig();
        const newVirtualModes = { ...config.virtualModes, ...updates };

        await AppConfigService.updateConfig({ virtualModes: newVirtualModes });
        res.json({ success: true, message: "Virtual Modes updated" });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config/analysisParams
 * Update Analysis Parameters
 */
router.put("/analysisParams", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const updates = req.body;
        const config = await AppConfigService.getConfig();
        const newParams = { ...config.analysisParams, ...updates };

        await AppConfigService.updateConfig({ analysisParams: newParams });
        res.json({ success: true, message: "Analysis Parameters updated" });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config/dataFormats
 * Update Data Formats
 */
router.put("/dataFormats", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const updates = req.body;
        const config = await AppConfigService.getConfig();
        const newFormats = { ...config.dataFormats, ...updates };

        await AppConfigService.updateConfig({ dataFormats: newFormats });
        res.json({ success: true, message: "Data Formats updated" });
    } catch (error) {
        next(error);
    }
});

/**
 * PUT /api/app-config/dataLookback
 * Update Data Lookback (Maps to analysisParams)
 */
router.put("/dataLookback", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { marketDataMonths, companyNewsDays, globalNewsDays } = req.body;
        const config = await AppConfigService.getConfig();

        const newParams = {
            ...config.analysisParams,
            marketDataLookbackMonths: marketDataMonths ?? config.analysisParams.marketDataLookbackMonths,
            companyNewsLookbackDays: companyNewsDays ?? config.analysisParams.companyNewsLookbackDays,
            globalNewsLookbackDays: globalNewsDays ?? config.analysisParams.globalNewsLookbackDays,
        };

        await AppConfigService.updateConfig({ analysisParams: newParams });
        res.json({ success: true, message: "Data Lookback updated" });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/app-config/reset
 * Reset to defaults
 */
router.post("/reset", async (req: Request, res: Response, next: NextFunction) => {
    try {
        await AppConfigService.resetToDefaults();
        res.json({ success: true, message: "Configuration reset to defaults" });
    } catch (error) {
        next(error);
    }
});

export default router;
