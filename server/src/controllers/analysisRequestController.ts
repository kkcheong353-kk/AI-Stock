/**
 * 歷史查詢記錄控制器
 * 處理歷史查詢記錄的相關業務邏輯
 */
import { AnalysisRequest } from "@/models";
import { Request, Response } from "express";

/**
 * 獲取所有歷史查詢記錄
 * GET /analysisRequests
 */
export const getAnalysisRequests = async (req: Request, res: Response) => {
    try {
        // 查詢所有請求記錄，按創建時間降序排列
        const analysisRequests = await AnalysisRequest.find({})
            .sort({ createdAt: -1 })
            .select({
                requestId: 1,
                ticker: 1,
                tradingDateStr: 1,
                marketType: 1,
                status: 1,
                progress: 1,
                createdAt: 1,
                _id: 0 // 不返回 MongoDB 的 _id 字段
            });

        // 格式化數據以匹配前端接口
        const formattedAnalysisRequests = analysisRequests.map(analysisRequest => ({
            requestId: analysisRequest.requestId,
            ticker: analysisRequest.ticker,
            tradingDateStr: analysisRequest.tradingDateStr,
            marketType: analysisRequest.marketType,
            status: analysisRequest.status,
            progress: analysisRequest.progress || 0,
            createdAt: analysisRequest.createdAt?.toISOString() || new Date().toISOString()
        }));

        res.json({
            success: true,
            data: formattedAnalysisRequests,
            count: formattedAnalysisRequests.length
        });

    } catch (error) {
        console.error("獲取歷史查詢記錄失敗:", error);
        res.status(500).json({
            success: false,
            message: "獲取歷史記錄失敗",
            error: process.env.NODE_ENV === "development" ? (error as Error).message : undefined
        });
    }
};