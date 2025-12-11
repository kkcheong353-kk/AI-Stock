---
description: 在後端專案中實作認證功能 API
---

# 實作認證功能 Workflow（後端）

此 workflow 說明如何在 Node.js + Express + MongoDB 專案中實作完整的認證功能 API。

---

## 技術棧

-   Node.js + TypeScript
-   Express
-   MongoDB + Mongoose
-   JWT (jsonwebtoken)
-   bcrypt（密碼加密）
-   nodemailer（發送 email）

---

## 步驟

### 1. 安裝依賴

```powershell
cd server
pnpm add jsonwebtoken bcryptjs
pnpm add nodemailer
pnpm add -D @types/jsonwebtoken @types/bcryptjs @types/nodemailer
```

### 2. 建立 User Model

建立 `server/src/models/User.ts`：

```typescript
import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export interface IUser extends Document {
    username: string;
    email: string;
    password: string;
    displayName: string;
    role: "user" | "admin";
    tel?: string;
    isEmailVerified: boolean;
    emailVerificationToken?: string;
    emailVerificationExpires?: Date;
    passwordResetToken?: string;
    passwordResetExpires?: Date;
    comparePassword(candidatePassword: string): Promise<boolean>;
    generateEmailVerificationToken(): string;
    generatePasswordResetToken(): string;
}

const userSchema = new Schema<IUser>(
    {
        username: { type: String, required: true, unique: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        displayName: { type: String, required: true },
        role: { type: String, enum: ["user", "admin"], default: "user" },
        tel: String,
        isEmailVerified: { type: Boolean, default: false },
        emailVerificationToken: String,
        emailVerificationExpires: Date,
        passwordResetToken: String,
        passwordResetExpires: Date,
    },
    { timestamps: true }
);

// 密碼加密 middleware
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// 比對密碼
userSchema.methods.comparePassword = async function (candidatePassword: string) {
    return bcrypt.compare(candidatePassword, this.password);
};

// 生成 email 驗證 token
userSchema.methods.generateEmailVerificationToken = function () {
    const token = crypto.randomBytes(32).toString("hex");
    this.emailVerificationToken = crypto.createHash("sha256").update(token).digest("hex");
    this.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    return token;
};

// 生成密碼重置 token
userSchema.methods.generatePasswordResetToken = function () {
    const token = crypto.randomBytes(32).toString("hex");
    this.passwordResetToken = crypto.createHash("sha256").update(token).digest("hex");
    this.passwordResetExpires = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour
    return token;
};

export const User = mongoose.model<IUser>("User", userSchema);
```

### 3. 建立 JWT Utils

建立 `server/src/utils/jwtUtils.ts`：

```typescript
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export interface JwtPayload {
    userId: string;
    username: string;
    email: string;
    role: string;
}

export function generateToken(payload: JwtPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JwtPayload {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
}
```

### 4. 建立 Auth Middleware

建立 `server/src/middlewares/authMiddleware.ts`：

```typescript
import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwtUtils";

declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: string;
                username: string;
                email: string;
                role: string;
            };
        }
    }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.headers.authorization?.replace("Bearer ", "");

        if (!token) {
            return res.status(401).json({
                success: false,
                error: "No token provided",
            });
        }

        const decoded = verifyToken(token);
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({
            success: false,
            error: "Invalid token",
        });
    }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({
            success: false,
            error: "Admin access required",
        });
    }
    next();
};
```

### 5. 建立 Auth Controller

建立 `server/src/controllers/authController.ts`：

```typescript
import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { User } from "../models/User";
import { generateToken } from "../utils/jwtUtils";

// 註冊
export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { username, email, password, displayName, tel } = req.body;

        // 檢查使用者是否存在
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: "Username or email already exists",
            });
        }

        // 建立使用者
        const user = new User({ username, email, password, displayName, tel });
        const verificationToken = user.generateEmailVerificationToken();
        await user.save();

        // TODO: 發送驗證 email
        // await sendVerificationEmail(user.email, verificationToken)

        res.status(201).json({
            success: true,
            message: "Registration successful",
            data: { userId: user._id, username: user.username, email: user.email },
        });
    } catch (error) {
        next(error);
    }
};

// 登入
export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { username, password } = req.body;

        // 支援 email 或 username 登入
        const isEmail = username.includes("@");
        const query = isEmail ? { email: username } : { username };
        const user = await User.findOne(query);

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                error: "Invalid credentials",
            });
        }

        // 生成 token
        const token = generateToken({
            userId: user._id.toString(),
            username: user.username,
            email: user.email,
            role: user.role,
        });

        res.json({
            success: true,
            message: "Login successful",
            data: {
                token,
                user: {
                    userId: user._id,
                    username: user.username,
                    email: user.email,
                    displayName: user.displayName,
                    role: user.role,
                    tel: user.tel,
                    isEmailVerified: user.isEmailVerified,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

// 取得當前使用者
export const getCurrentUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await User.findById(req.user!.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                error: "User not found",
            });
        }

        res.json({
            success: true,
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};

// 驗證 Email
export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { token } = req.params;
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await User.findOne({
            emailVerificationToken: hashedToken,
            emailVerificationExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                error: "Token is invalid or has expired",
            });
        }

        user.isEmailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpires = undefined;
        await user.save();

        res.json({
            success: true,
            message: "Email verified successfully",
        });
    } catch (error) {
        next(error);
    }
};

// 更多功能：forgotPassword, resetPassword, updateProfile...
// 參考完整實作請看專案中的 authController.ts
```

### 6. 建立 Routes

建立 `server/src/routes/auth.ts`：

```typescript
import { Router } from "express";
import * as authController from "../controllers/authController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

// 公開路由
router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/verify-email/:token", authController.verifyEmail);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password/:token", authController.resetPassword);

// 需要認證的路由
router.get("/me", authenticate, authController.getCurrentUser);
router.post("/resend-verification", authenticate, authController.resendVerificationEmail);
router.put("/profile", authenticate, authController.updateProfile);

export default router;
```

### 7. 註冊 Routes

在 `server/src/index.ts` 中：

```typescript
import authRoutes from "./routes/auth";

app.use("/api/auth", authRoutes);
```

### 8. 設定環境變數

在 `.env` 中加入：

```env
JWT_SECRET=your-super-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Email 設定（使用 Gmail 範例）
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourapp.com
```

---

## API 端點總覽

| 端點                              | 方法 | 認證 | 說明           |
| --------------------------------- | ---- | ---- | -------------- |
| `/api/auth/register`              | POST | ❌   | 註冊新使用者   |
| `/api/auth/login`                 | POST | ❌   | 登入           |
| `/api/auth/me`                    | GET  | ✅   | 取得當前使用者 |
| `/api/auth/verify-email/:token`   | GET  | ❌   | 驗證 email     |
| `/api/auth/resend-verification`   | POST | ✅   | 重新發送驗證信 |
| `/api/auth/forgot-password`       | POST | ❌   | 忘記密碼       |
| `/api/auth/reset-password/:token` | POST | ❌   | 重置密碼       |
| `/api/auth/profile`               | PUT  | ✅   | 更新個人資料   |

---

## 回應格式

### 成功回應

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    "token": "jwt-token",
    "user": { ... }
  }
}
```

### 錯誤回應

```json
{
    "success": false,
    "error": "Error message",
    "errorCode": "OPTIONAL_ERROR_CODE"
}
```

---

## 安全性建議

> [!IMPORTANT]
>
> -   **JWT Secret**: 使用強密碼，不要提交到 Git
> -   **密碼加密**: 使用 bcrypt，salt rounds 至少 10
> -   **Token 過期**: 設定合理的過期時間（建議 7 天）
> -   **HTTPS**: 生產環境必須使用 HTTPS
> -   **Rate Limiting**: 加入登入失敗次數限制

> [!TIP]
>
> -   使用 HttpOnly Cookie 儲存 token 更安全
> -   實作 Refresh Token 機制延長登入時效
> -   記錄登入失敗次數，防止暴力破解

---

## 相關文檔

-   [前端認證功能 Workflow](./add-auth-frontend.md)
-   [認證功能使用規範](../standards/frontend/authentication.md)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-12 | 初始版本 | -    |
