import { Router } from "express";
import { analysisController } from "@/controllers";
import { validateAnalyzeRequest } from "@/middlewares/validation";

const router = Router();

// Routes
router.post("/", validateAnalyzeRequest, analysisController.analyzeRequest);
router.get("/:requestId/stream", analysisController.getStatusStream);
router.get("/requests", analysisController.getRequests);

export default router;
