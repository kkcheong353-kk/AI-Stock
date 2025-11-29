import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwtUtils";

// Extend Express Request type to include user
declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: string;
                username: string;
                email: string;
                role: "admin" | "user";
            };
        }
    }
}

/**
 * Authentication Middleware - Verifies JWT Token
 * Supports token from Authorization Header or Query Parameter (for SSE)
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        let token: string | undefined;

        // Method 1: Get from Authorization Header (Bearer token)
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7);
        }

        // Method 2: Get from Query Parameter (for SSE)
        if (!token && req.query.token) {
            token = req.query.token as string;
        }

        // If no token provided
        if (!token) {
            return res.status(401).json({
                success: false,
                error: "Unauthorized: No token provided",
            });
        }

        // Verify token
        try {
            const decoded = verifyToken(token);

            // Attach user info to request
            req.user = {
                userId: decoded.userId,
                username: decoded.username,
                email: decoded.email,
                role: decoded.role,
            };

            next();
        } catch (error) {
            return res.status(401).json({
                success: false,
                error: "Unauthorized: Invalid or expired token",
            });
        }
    } catch (error) {
        console.error("Authentication middleware error:", error);
        return res.status(500).json({
            success: false,
            error: "Internal server error during authentication",
        });
    }
};

/**
 * Optional Authentication Middleware
 * If token exists, verify it. If not, proceed without user info.
 */
export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
    try {
        let token: string | undefined;

        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7);
        }

        if (!token && req.query.token) {
            token = req.query.token as string;
        }

        if (token) {
            try {
                const decoded = verifyToken(token);
                req.user = {
                    userId: decoded.userId,
                    username: decoded.username,
                    email: decoded.email,
                    role: decoded.role,
                };
            } catch (error) {
                // Invalid token, but we proceed as unauthenticated
                console.warn("Optional auth: Invalid token provided");
            }
        }

        next();
    } catch (error) {
        next();
    }
};

/**
 * Role Authorization Middleware
 * Checks if the authenticated user has one of the allowed roles
 */
export const requireRole = (allowedRoles: Array<"admin" | "user">) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: "Unauthorized: Authentication required",
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: `Forbidden: Requires one of roles: ${allowedRoles.join(", ")}`,
            });
        }

        next();
    };
};

/**
 * Resource Owner or Admin Middleware
 * Checks if the authenticated user is the owner of the resource or an admin
 * @param getUserIdFromRequest Function to extract the resource owner's ID from the request
 */
export const requireOwnerOrAdmin = (getUserIdFromRequest: (req: Request) => Promise<string | null>) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    error: "Unauthorized: Authentication required",
                });
            }

            // Admin can access everything
            if (req.user.role === "admin") {
                return next();
            }

            // Get resource owner ID
            const resourceOwnerId = await getUserIdFromRequest(req);

            if (!resourceOwnerId) {
                // If resource has no owner (e.g. legacy data), decide policy.
                // For now, let's assume if it has no owner, it might be public or system owned.
                // But strictly, if we can't determine owner, we might block or allow based on requirement.
                // Let's block for safety unless it's explicitly null (meaning system/public).
                // If resource not found, it should probably be handled by the controller,
                // but here we might return 404 if the retrieval function implies existence check.
                // If getUserIdFromRequest returns null because resource doesn't exist, we might want to let controller handle 404.
                // But usually this middleware is used when we know resource ID is in params.

                // If the function returns null, it means either resource not found or no user ID on resource.
                // We'll assume "Resource not found" or "Access denied"
                return res.status(404).json({
                    success: false,
                    error: "Resource not found or access denied",
                });
            }

            // Check ownership
            if (req.user.userId !== resourceOwnerId) {
                return res.status(403).json({
                    success: false,
                    error: "Forbidden: You can only access your own resources",
                });
            }

            next();
        } catch (error) {
            console.error("Owner check failed:", error);
            return res.status(500).json({
                success: false,
                error: "Internal server error during permission check",
            });
        }
    };
};
