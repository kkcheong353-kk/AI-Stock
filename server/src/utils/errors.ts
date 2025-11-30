export class AppError extends Error {
    public statusCode: number;
    public errorCode: string;
    public isOperational: boolean;
    public originalError?: any;

    constructor(message: string, statusCode: number, errorCode?: string, originalError?: any) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode || "INTERNAL_SERVER_ERROR";
        this.isOperational = true;
        this.originalError = originalError;
        Error.captureStackTrace(this, this.constructor);
    }
}

export class BadRequestError extends AppError {
    constructor(message: string = "Bad Request", errorCode: string = "BAD_REQUEST", originalError?: any) {
        super(message, 400, errorCode, originalError);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = "Unauthorized", errorCode: string = "UNAUTHORIZED", originalError?: any) {
        super(message, 401, errorCode, originalError);
    }
}

export class ForbiddenError extends AppError {
    constructor(message: string = "Forbidden", errorCode: string = "FORBIDDEN", originalError?: any) {
        super(message, 403, errorCode, originalError);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found", errorCode: string = "NOT_FOUND", originalError?: any) {
        super(message, 404, errorCode, originalError);
    }
}

export class ConflictError extends AppError {
    constructor(message: string = "Conflict", errorCode: string = "CONFLICT", originalError?: any) {
        super(message, 409, errorCode, originalError);
    }
}

export class InternalServerError extends AppError {
    constructor(message: string = "Internal Server Error", errorCode: string = "INTERNAL_SERVER_ERROR", originalError?: any) {
        super(message, 500, errorCode, originalError);
    }
}
