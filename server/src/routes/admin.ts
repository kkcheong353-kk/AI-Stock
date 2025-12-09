import { Router } from "express";
import { authenticate, requireRole } from "@/middlewares/authMiddleware";
import { getSystemSettings, updateMarketSettings, updateAPISettings } from "../controllers/systemSettingsController";
import appConfigRoutes from "./appConfig";
import stockManagementRoutes from "./stockManagement";

const router = Router();

// Enforce Admin Access for ALL admin routes
router.use(authenticate);
router.use(requireRole(["admin"]));

// Sub-modules
router.use("/config", appConfigRoutes); // /api/admin/config
router.use("/stocks", stockManagementRoutes); // /api/admin/stocks

// System Settings (Legacy/Specific)
router.get("/settings", getSystemSettings);
router.put("/settings/markets", updateMarketSettings);
router.put("/settings/api", updateAPISettings);

export default router;
