import { Router } from "express";
import { authenticate } from "@/middlewares/authMiddleware";
import { getMarkets } from "@/controllers/marketSettingsController";

const router = Router();

// Publicly accessible markets configuration (Authenticated users)
router.get("/", authenticate, getMarkets);

export default router;
