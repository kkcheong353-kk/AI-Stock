import jwt from "jsonwebtoken";

interface TokenPayload {
    userId: string;
    username: string;
    email: string;
    role: "admin" | "user";
}

export interface DecodedToken extends TokenPayload {
    iat: number;
    exp: number;
}

const getSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
    }
    return secret;
};

const getExpiresIn = (): string => {
    return process.env.JWT_EXPIRES_IN || "24h";
};

export const generateToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, getSecret(), {
        expiresIn: getExpiresIn(),
    } as jwt.SignOptions);
};

export const verifyToken = (token: string): DecodedToken => {
    return jwt.verify(token, getSecret()) as DecodedToken;
};

export const decodeToken = (token: string): DecodedToken | null => {
    return jwt.decode(token) as DecodedToken;
};
