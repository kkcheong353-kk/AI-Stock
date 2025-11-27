/**
 * 歷史查詢記錄控制器
 * 處理歷史查詢記錄的相關業務邏輯
 */
import { Request } from "@/models";
import { Request as ExpressRequest, Response } from "express";

/**
 * 獲取所有歷史查詢記錄
 * GET /requests
 */
export const getRequests = async (req: ExpressRequest, res: Response) => {
    try {
        // 查詢所有請求記錄，按創建時間降序排列
        const requests = await Request.find({})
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
        const formattedRequests = requests.map(request => ({
            requestId: request.requestId,
            ticker: request.ticker,
            tradingDateStr: request.tradingDateStr,
            marketType: request.marketType,
            status: request.status,
            progress: request.progress || 0,
            createdAt: request.createdAt?.toISOString() || new Date().toISOString()
        }));

        res.json({
            success: true,
            data: formattedRequests,
            count: formattedRequests.length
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