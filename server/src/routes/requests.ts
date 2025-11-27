/**
 * 歷史查詢記錄路由
 * 定義歷史查詢記錄相關的 API 端點
 */
import express from "express";
import { getRequests } from "@/controllers";

const router = express.Router();

/**
 * 獲取所有歷史查詢記錄
 * GET /requests
 */
router.get("/requests", getRequests);

export default router;