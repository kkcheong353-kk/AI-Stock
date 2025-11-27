import express from "express";
import analysisRoutes from "./analysis";

const router = express.Router();

// Mount analysis routes under /api/analysis prefix
router.use("/api/analysis", analysisRoutes);

export default router;