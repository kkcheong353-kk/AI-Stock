/**
 * 歷史查詢記錄路由
 * 定義歷史查詢記錄相關的 API 端點
 */
import express from "express";
import { getTradingRequests } from "@/controllers";

const router = express.Router();

/**
 * 獲取所有歷史查詢記錄
 * GET /tradingRequests
 */
router.get("/tradingRequests", getTradingRequests);

export default router;