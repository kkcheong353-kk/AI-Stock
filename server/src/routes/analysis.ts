import { Router } from "express";
import { analysisController } from "@/controllers";
import { validateAnalyzeRequest } from "@/middlewares/validation";

const router = Router();

// Routes
router.post("/", analysisController.analyzeRequest);
router.post("/retry/:requestId", analysisController.retryRequest);
router.get("/status/:requestId", analysisController.getStatusStream);
router.get("/requests", analysisController.getRequests);
router.delete("/:requestId", analysisController.deleteRequest);

export default router;
