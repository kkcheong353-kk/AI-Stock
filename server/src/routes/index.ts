import express from "express";
import analysisRoutes from "./analysis";

const router = express.Router();

// Mount analysis routes
router.use("/", analysisRoutes);

export default router;