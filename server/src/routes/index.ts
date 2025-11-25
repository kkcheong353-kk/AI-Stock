import express from "express";
import { analysisController } from "../controllers/analysisController";
import { validateAnalyzeRequest } from "../middlewares/validation";

const router = express.Router();

// Analysis routes
router.post("/analyze", validateAnalyzeRequest, analysisController.analyzeRequest);
router.get("/status/:requestId/stream", analysisController.getStatusStream);
router.get("/status/:requestId", analysisController.getStatus);

export default router;