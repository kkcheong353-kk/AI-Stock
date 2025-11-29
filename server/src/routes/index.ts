import { Router } from "express";
import analysisRoutes from "./analysis";
import authRoutes from "./auth";

const router = Router();

// Mount analysis routes under /api/analysis prefix
router.use("/api/analysis", analysisRoutes);
router.use("/api/auth", authRoutes);

export default router;
