import express from "express";
import analysisRoutes from "./analysis";
import requestsRoutes from "./requests";

const router = express.Router();

// Mount analysis routes
router.use("/", analysisRoutes);

// Mount requests routes
router.use("/", requestsRoutes);

export default router;