import express from "express";
import analysisRoutes from "./analysis";
import tradingRequestsRoutes from "./tradingRequests";

const router = express.Router();

// Mount analysis routes
router.use("/", analysisRoutes);

// Mount requests routes
router.use("/", tradingRequestsRoutes);

export default router;