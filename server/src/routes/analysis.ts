import { Router } from "express";
import * as analysisController from "../controllers/analysisController";
import { authenticate, requireRole, requireOwnerOrAdmin } from "../middlewares/authMiddleware";
import { AnalysisRequest } from "../models/AnalysisRequest";

const router = Router();

/**
 * POST /analyze
 * Start a new analysis
 * Requires: Authentication
 */
router.post("/start", authenticate, analysisController.startAnalysis);

/**
 * GET /events/user
 * SSE stream for all user's requests
 * Requires: Authentication
 */
router.get("/events/user", authenticate, analysisController.getUserRequestsStream);

/**
 * GET /events/:requestId
 * SSE stream for analysis progress
 * Requires: Authentication + Owner or Admin
 */
router.get(
    "/events/:requestId",
    authenticate,
    requireOwnerOrAdmin(async (req) => {
        const request = await AnalysisRequest.findOne({ requestId: req.params.requestId });
        return request?.userId?.toString() || null;
    }),
    analysisController.getStatusStream
);

/**
 * GET /requests
 * Get analysis history
 * Requires: Authentication
 */
router.get("/requests", authenticate, analysisController.getRequests);

/**
 * DELETE /requests/:requestId
 * Delete an analysis request
 * Requires: Authentication + Owner or Admin
 */
router.delete(
    "/requests/:requestId",
    authenticate,
    requireOwnerOrAdmin(async (req) => {
        const request = await AnalysisRequest.findOne({ requestId: req.params.requestId });
        return request?.userId?.toString() || null;
    }),
    analysisController.deleteRequest
);

/**
 * POST /requests/:requestId/retry
 * Retry a failed analysis
 * Requires: Authentication + Owner or Admin
 */
router.post(
    "/requests/:requestId/retry",
    authenticate,
    requireOwnerOrAdmin(async (req) => {
        const request = await AnalysisRequest.findOne({ requestId: req.params.requestId });
        return request?.userId?.toString() || null;
    }),
    analysisController.retryAnalysis
);

/**
 * GET /admin/all-requests
 * Get all requests (Admin only)
 */
router.get("/admin/all-requests", authenticate, requireRole(["admin"]), analysisController.getAllRequestsForAdmin);

export default router;
