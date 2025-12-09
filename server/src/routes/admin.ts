import { Router } from "express";
import { authenticate, requireRole } from "@/middlewares/authMiddleware";
import { getMarkets, updateMarketSettings } from "../controllers/marketSettingsController";
import appConfigRoutes from "./appConfig";
import stockManagementRoutes from "./stockManagement";

const router = Router();

// Enforce Admin Access for ALL admin routes
router.use(authenticate);
router.use(requireRole(["admin"]));

// Sub-modules
router.use("/config", appConfigRoutes); // /api/admin/config
router.use("/stocks", stockManagementRoutes); // /api/admin/stocks

// Market Settings (Standardized)
router.get("/markets", getMarkets); // /api/admin/markets
router.put("/markets", updateMarketSettings);

export default router;
