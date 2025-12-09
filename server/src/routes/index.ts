import { Router } from "express";
import analysisRoutes from "./analysis";
import authRoutes from "./auth";
import userConfigRoutes from "./userConfig";
import stockSearchRoutes from "./stockSearch";
import marketsRoutes from "./markets";
import adminRoutes from "./admin";

const router = Router();

// Mount routes (prefix /api is added in server.ts)
router.use("/analysis", analysisRoutes);
router.use("/auth", authRoutes);
router.use("/user-config", userConfigRoutes);
router.use("/stocks", stockSearchRoutes); // Public Search
router.use("/markets", marketsRoutes); // Public Markets Config (Authenticated)
router.use("/admin", adminRoutes);

export default router;
