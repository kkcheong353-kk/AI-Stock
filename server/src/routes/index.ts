import { Router } from "express";
import analysisRoutes from "./analysis";
import authRoutes from "./auth";
import appConfigRoutes from "./appConfig";
import userConfigRoutes from "./userConfig";
import stockSearchRoutes from "./stockSearch";
import stockManagementRoutes from "./stockManagement";

const router = Router();

// Mount routes (prefix /api is added in server.ts)
router.use("/analysis", analysisRoutes);
router.use("/auth", authRoutes);
router.use("/app-config", appConfigRoutes);
router.use("/user-config", userConfigRoutes);
router.use("/stocks", stockSearchRoutes);
router.use("/stock-management", stockManagementRoutes);

export default router;
