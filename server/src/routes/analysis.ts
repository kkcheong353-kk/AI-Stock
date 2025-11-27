import { Router } from "express";
import { analysisController } from "@/controllers";
import { validateAnalyzeRequest } from "../middlewares/validation";

const router = Router();

// Routes
router.post("/analyze", validateAnalyzeRequest, analysisController.analyzeRequest);
router.get("/status/:requestId/stream", analysisController.getStatusStream);

export default router;
