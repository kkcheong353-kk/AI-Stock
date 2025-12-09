import { Router } from "express";
import analysisRoutes from "./analysis";
import authRoutes from "./auth";
import userConfigRoutes from "./userConfig";
import stockSearchRoutes from "./stockSearch";
import adminRoutes from "./admin";

const router = Router();

// Mount routes (prefix /api is added in server.ts)
router.use("/analysis", analysisRoutes);
router.use("/auth", authRoutes);
router.use("/user-config", userConfigRoutes);
router.use("/stocks", stockSearchRoutes); // Public Search
router.use("/admin", adminRoutes);

export default router;
