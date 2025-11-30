import { Router } from "express";
import analysisRoutes from "./analysis";
import authRoutes from "./auth";
import appConfigRoutes from "./appConfig";
import userConfigRoutes from "./userConfig";

const router = Router();

// Mount analysis routes under /api/analysis prefix
router.use("/api/analysis", analysisRoutes);
router.use("/api/auth", authRoutes);
router.use("/api/app-config", appConfigRoutes);
router.use("/api/user-config", userConfigRoutes);

export default router;
