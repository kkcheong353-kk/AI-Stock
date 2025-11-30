export class AppError extends Error {
    public statusCode: number;
    public isOperational: boolean;
    public originalError?: any;

    constructor(message: string, statusCode: number, originalError?: any) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        this.originalError = originalError;
        Error.captureStackTrace(this, this.constructor);
    }
}

export class BadRequestError extends AppError {
    constructor(message: string = "Bad Request", originalError?: any) {
        super(message, 400, originalError);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string = "Unauthorized", originalError?: any) {
        super(message, 401, originalError);
    }
}

export class ForbiddenError extends AppError {
    constructor(message: string = "Forbidden", originalError?: any) {
        super(message, 403, originalError);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found", originalError?: any) {
        super(message, 404, originalError);
    }
}

export class ConflictError extends AppError {
    constructor(message: string = "Conflict", originalError?: any) {
        super(message, 409, originalError);
    }
}

export class InternalServerError extends AppError {
    constructor(message: string = "Internal Server Error", originalError?: any) {
        super(message, 500, originalError);
    }
}
