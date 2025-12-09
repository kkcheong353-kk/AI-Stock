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

        const llmKeys = config.apiKeys.llm.map((k: any) => ({
            _id: k._id,
            ...(k.toObject ? k.toObject() : k),
            key: maskKey(k.key),
        }));

        const dataKeys = config.apiKeys.data.map((k: any) => ({
            _id: k._id,
            ...(k.toObject ? k.toObject() : k),
            key: maskKey(k.key),
        }));

        res.json({
            success: true,
            data: {
                llm: llmKeys,
                data: dataKeys,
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
        // keyType: "llm" | "data"
        const { keyType, provider, key, dailyLimit, notes, model, roles, llmConfig } = req.body;

        if (!["llm", "data"].includes(keyType)) {
            throw new BadRequestError("Invalid key type. Must be 'llm' or 'data'");
        }

        if (!key) {
            throw new BadRequestError("Key is required");
        }

        const config = await AppConfigService.getConfig();

        // Check duplicate
        const exists = config.apiKeys[keyType as "llm" | "data"].some((k: any) => k.key === key);
        if (exists) {
            throw new BadRequestError("API Key already exists");
        }

        const newKey: any = {
            key,
            provider,
            isActive: true,
            usageCount: 0,
            errorCount: 0,
            dailyLimit: dailyLimit || undefined,
            notes,
            lastResetAt: new Date(),
        };

        if (keyType === "llm") {
            if (!model) throw new BadRequestError("Model is required for LLM keys");
            if (!roles || roles.length === 0) throw new BadRequestError("At least one role is required for LLM keys");

            newKey.model = model;
            newKey.roles = roles;
            newKey.llmConfig = llmConfig || {};
        }

        await AppConfigService.updateConfig({
            [`apiKeys.${keyType}`]: [...config.apiKeys[keyType as "llm" | "data"], newKey],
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
        const { keyId, keyType, isActive, dailyLimit, notes, model, roles, llmConfig } = req.body;

        if (!keyId) {
            throw new BadRequestError("Key ID is required");
        }

        // Try to infer keyType if not provided (for backward compatibility if mostly UI sends it)
        // But better to require it or search both
        const config = await AppConfigService.getConfig();
        let targetKey: any = null;
        let foundType = keyType;

        if (foundType) {
            targetKey = config.apiKeys[foundType as "llm" | "data"].find((k: any) => k._id.toString() === keyId);
        } else {
            // Search in both
            for (const type of ["llm", "data"] as const) {
                const key = config.apiKeys[type].find((k: any) => k._id.toString() === keyId);
                if (key) {
                    targetKey = key;
                    foundType = type;
                    break;
                }
            }
        }

        if (!targetKey) {
            throw new NotFoundError("API Key not found");
        }

        // Update fields
        if (isActive !== undefined) targetKey.isActive = isActive;
        if (dailyLimit !== undefined) targetKey.dailyLimit = dailyLimit;
        if (notes !== undefined) targetKey.notes = notes;

        // LLM specific updates
        if (foundType === "llm") {
            if (model !== undefined) targetKey.model = model;
            if (roles !== undefined) targetKey.roles = roles;
            if (llmConfig !== undefined) targetKey.llmConfig = { ...targetKey.llmConfig, ...llmConfig };
        }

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
        const { keyId, keyType } = req.body;

        if (!keyId) {
            throw new BadRequestError("Key ID is required");
        }

        const config = await AppConfigService.getConfig();

        if (keyType) {
            config.apiKeys[keyType as "llm" | "data"].pull({ _id: keyId });
        } else {
            // Attempt to remove from all
            config.apiKeys.llm.pull({ _id: keyId });
            config.apiKeys.data.pull({ _id: keyId });
        }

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
 * PUT /api/app-config/cacheSettings
 * Update Cache Settings
 */
router.put("/cacheSettings", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const updates = req.body;
        const config = await AppConfigService.getConfig();
        const newSettings = { ...config.cacheSettings, ...updates };

        await AppConfigService.updateConfig({ cacheSettings: newSettings });
        res.json({ success: true, message: "Cache Settings updated" });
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
