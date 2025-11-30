import { Request, Response, NextFunction } from "express";
import { AppError } from "@/utils/errors";

export const errorHandler = (error: Error, req: Request, res: Response, next: NextFunction) => {
    // 1. 判斷是否為已知的操作錯誤
    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            success: false,
            errorCode: error.errorCode,
            error: error.message,
            details: process.env.NODE_ENV === "development" && error.originalError ? error.originalError : undefined,
        });
    }

    // 2. Mongoose 驗證錯誤
    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            errorCode: "VALIDATION_ERROR",
            error: "Validation failed",
            details: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }

    // 3. Mongoose Cast 錯誤（無效的 ObjectId）
    if (error.name === "CastError") {
        return res.status(400).json({
            success: false,
            errorCode: "INVALID_ID_FORMAT",
            error: "Invalid ID format",
        });
    }

    // 4. MongoDB 重複鍵錯誤
    if ((error as any).code === 11000) {
        return res.status(409).json({
            success: false,
            errorCode: "DUPLICATE_ENTRY",
            error: "Duplicate entry",
        });
    }

    // 5. 未預期的錯誤
    console.error("❌ Unexpected Error:", error);
    return res.status(500).json({
        success: false,
        errorCode: "INTERNAL_SERVER_ERROR",
        error: "Internal server error",
        details: process.env.NODE_ENV === "development" ? error.stack || error.message : undefined,
    });
};

// 404 處理中介軟體（放在所有路由之後）
export const notFoundHandler = (req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        errorCode: "ROUTE_NOT_FOUND",
        error: `Route ${req.method} ${req.path} not found`,
    });
};
