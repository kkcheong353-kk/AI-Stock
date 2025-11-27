import express from "express";
import analysisRoutes from "./analysis";
import analysisRequestsRoutes from "./analysisRequests";

const router = express.Router();

// Mount analysis routes
router.use("/", analysisRoutes);

// Mount requests routes
router.use("/", analysisRequestsRoutes);

export default router;