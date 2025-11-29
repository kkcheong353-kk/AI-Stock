export interface User {
    userId: string;
    username: string;
    email: string;
    displayName?: string;
    role: "admin" | "user";
    tel?: string;
    isEmailVerified: boolean;
}

export interface LoginCredentials {
    username: string;
    password: string;
}

export interface RegisterData {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    tel?: string;
}

export interface AuthResponse {
    success: boolean;
    token?: string;
    user?: User;
    message?: string;
    error?: string;
}
