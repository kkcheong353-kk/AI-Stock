import { Router } from "express";
import { getSystemSettings, updateMarketSettings, updateAPISettings } from "../controllers/systemSettingsController";

const router = Router();

// 系統設定路由
router.get("/settings", getSystemSettings);
router.put("/settings/markets", updateMarketSettings);
router.put("/settings/api", updateAPISettings);

export default router;
