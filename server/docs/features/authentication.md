# 認證系統

## 概述

Trading Agent 的認證系統基於 JWT (JSON Web Token) 實作,提供完整的使用者註冊、登入、Email 驗證和密碼重置功能。系統採用 bcrypt 進行密碼雜湊,並使用 crypto 模組生成安全的驗證 Token。

## 核心功能

### 使用者註冊

使用者可以透過提供 username、email 和 password 註冊新帳號。

**流程**:

1. 驗證輸入資料 (username、email、password)
2. 檢查 username 和 email 是否已存在
3. 使用 bcrypt 雜湊密碼 (salt rounds: 12)
4. 生成 Email 驗證 Token (有效期 1 小時)
5. 儲存使用者資料到 MongoDB
6. 發送驗證 Email
7. 回傳 Access Token 和 Refresh Token

**範例**:

```typescript
// server/src/controllers/authController.ts

export const register = async (req: Request, res: Response, next: NextFunction) => {
    const { username, email, password, displayName, tel } = req.body;

    // 檢查使用者是否已存在
    const existingUser = await User.findOne({
        $or: [{ username }, { email }],
    });

    if (existingUser) {
        throw new BadRequestError("Username or email already exists");
    }

    // 建立新使用者
    const user = new User({
        username,
        email,
        password, // 會在 pre-save hook 中自動雜湊
        displayName,
        tel,
    });

    // 生成 Email 驗證 Token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();

    // 發送驗證 Email
    await sendVerificationEmail(user.email, verificationToken);

    // 生成 JWT Token
    const accessToken = generateToken(user, "15m");
    const refreshToken = generateToken(user, "7d");

    res.status(201).json({
        success: true,
        data: {
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                displayName: user.displayName,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
            },
            accessToken,
            refreshToken,
        },
    });
};
```

### 使用者登入

使用者可以使用 username 或 email 搭配密碼登入系統。

**流程**:

1. 驗證輸入資料 (identifier、password)
2. 查詢使用者 (支援 username 或 email)
3. 驗證密碼 (使用 bcrypt.compare)
4. 生成 Access Token (15 分鐘) 和 Refresh Token (7 天)
5. 回傳使用者資訊和 Token

**範例**:

```typescript
// server/src/controllers/authController.ts

export const login = async (req: Request, res: Response, next: NextFunction) => {
    const { identifier, password } = req.body;

    // 查詢使用者 (支援 username 或 email)
    const user = await User.findOne({
        $or: [{ username: identifier }, { email: identifier }],
    });

    if (!user) {
        throw new UnauthorizedError("Invalid credentials");
    }

    // 驗證密碼
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        throw new UnauthorizedError("Invalid credentials");
    }

    // 生成 Token
    const accessToken = generateToken(user, "15m");
    const refreshToken = generateToken(user, "7d");

    res.json({
        success: true,
        data: {
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                displayName: user.displayName,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
            },
            accessToken,
            refreshToken,
        },
    });
};
```

### Email 驗證

使用者註冊後需要驗證 Email 才能使用完整功能。

**流程**:

1. 使用者點擊 Email 中的驗證連結
2. 系統驗證 Token 的有效性和過期時間
3. 標記使用者的 Email 為已驗證
4. 發送歡迎 Email

**Token 生成**:

```typescript
// server/src/models/User.ts

UserSchema.methods.generateEmailVerificationToken = function (): string {
    const token = crypto.randomBytes(32).toString("hex");
    this.emailVerificationToken = crypto.createHash("sha256").update(token).digest("hex");

    // Token 有效期 1 小時
    this.emailVerificationExpires = new Date(Date.now() + 60 * 60 * 1000);

    return token;
};
```

### 密碼重置

使用者可以透過 Email 重置忘記的密碼。

**流程**:

1. 使用者提供 Email 請求重置密碼
2. 系統生成密碼重置 Token (有效期 30 分鐘)
3. 發送重置密碼 Email
4. 使用者點擊 Email 中的連結並設定新密碼
5. 系統驗證 Token 並更新密碼

**Token 生成**:

```typescript
// server/src/models/User.ts

UserSchema.methods.generatePasswordResetToken = function (): string {
    const token = crypto.randomBytes(32).toString("hex");
    this.passwordResetToken = crypto.createHash("sha256").update(token).digest("hex");

    // Token 有效期 30 分鐘
    this.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);

    return token;
};
```

### JWT Token 管理

系統使用兩種 Token:

-   **Access Token**: 短期有效 (15 分鐘),用於 API 請求認證
-   **Refresh Token**: 長期有效 (7 天),用於更新 Access Token

**Token 結構**:

```typescript
// server/src/utils/jwtUtils.ts

interface TokenPayload {
    userId: string;
    username: string;
    email: string;
    role: "admin" | "user";
}
```

## 認證中介層

### authenticate

驗證 JWT Token 的中介層,支援從 Authorization Header 或 Query Parameter 取得 Token (用於 SSE)。

**使用方式**:

```typescript
// server/src/routes/analysis.ts

import { authenticate } from "../middlewares/authMiddleware";

router.get("/requests", authenticate, analysisController.getUserRequests);
```

**Token 來源**:

1. **Authorization Header**: `Bearer <token>`
2. **Query Parameter**: `?token=<token>` (用於 SSE 連線)

**實作**:

```typescript
// server/src/middlewares/authMiddleware.ts

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    let token: string | undefined;

    // 方法 1: 從 Authorization Header 取得
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.substring(7);
    }

    // 方法 2: 從 Query Parameter 取得 (用於 SSE)
    if (!token && req.query.token) {
        token = req.query.token as string;
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            error: "Unauthorized: No token provided",
        });
    }

    // 驗證 Token
    const decoded = verifyToken(token);
    req.user = {
        userId: decoded.userId,
        username: decoded.username,
        email: decoded.email,
        role: decoded.role,
    };

    next();
};
```

### optionalAuth

可選的認證中介層,如果有 Token 則驗證,沒有則繼續執行。

**使用情境**: 某些端點可以讓未登入使用者存取,但登入使用者可以獲得額外資訊。

### requireRole

角色授權中介層,檢查使用者是否具有指定角色。

**使用方式**:

```typescript
import { requireRole } from "../middlewares/authMiddleware";

// 只允許 admin 存取
router.delete("/users/:id", authenticate, requireRole(["admin"]), userController.deleteUser);
```

### requireOwnerOrAdmin

資源擁有者或管理員中介層,檢查使用者是否為資源擁有者或管理員。

**使用方式**:

```typescript
import { requireOwnerOrAdmin } from "../middlewares/authMiddleware";

router.delete(
    "/requests/:id",
    authenticate,
    requireOwnerOrAdmin(async (req) => {
        const request = await AnalysisRequest.findById(req.params.id);
        return request?.userId.toString() || null;
    }),
    analysisController.deleteRequest
);
```

## 資料模型

### User Model

```typescript
// server/src/models/User.ts

export interface IUser extends Document {
    username: string; // 使用者名稱 (唯一)
    email: string; // Email (唯一)
    password?: string; // 密碼 (雜湊後)
    displayName?: string; // 顯示名稱
    role: "admin" | "user"; // 角色
    tel?: string; // 電話
    isEmailVerified: boolean; // Email 是否已驗證
    emailVerificationToken?: string; // Email 驗證 Token (雜湊後)
    emailVerificationExpires?: Date; // Email 驗證 Token 過期時間
    passwordResetToken?: string; // 密碼重置 Token (雜湊後)
    passwordResetExpires?: Date; // 密碼重置 Token 過期時間
    createdAt: Date; // 建立時間
    updatedAt: Date; // 更新時間

    // 方法
    comparePassword(candidatePassword: string): Promise<boolean>;
    generateEmailVerificationToken(): string;
    generatePasswordResetToken(): string;
}
```

**密碼雜湊**: 使用 bcrypt 在 pre-save hook 中自動雜湊密碼 (salt rounds: 12)

```typescript
UserSchema.pre<IUser>("save", async function (next) {
    if (!this.isModified("password")) return next();

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password!, salt);
    next();
});
```

## API 端點

所有認證相關的 API 端點都在 `/api/auth` 路徑下:

| 端點                     | 方法 | 說明               | 認證 |
| ------------------------ | ---- | ------------------ | ---- |
| `/register`              | POST | 註冊新使用者       | ❌   |
| `/login`                 | POST | 使用者登入         | ❌   |
| `/verify-email/:token`   | GET  | 驗證 Email         | ❌   |
| `/forgot-password`       | POST | 請求重置密碼       | ❌   |
| `/reset-password/:token` | POST | 重置密碼           | ❌   |
| `/resend-verification`   | POST | 重新發送驗證 Email | ✅   |
| `/me`                    | GET  | 取得目前使用者資訊 | ✅   |
| `/profile`               | PUT  | 更新使用者資料     | ✅   |

詳細 API 文檔請參考 [認證 API](../api/authentication.md)

## 安全性考量

### 密碼安全

-   使用 bcrypt 雜湊密碼 (salt rounds: 12)
-   密碼不會以明文儲存或傳輸
-   密碼驗證失敗時不透露具體原因 (使用者不存在 vs 密碼錯誤)

### Token 安全

-   Email 驗證和密碼重置 Token 使用 SHA-256 雜湊後儲存
-   Token 有明確的過期時間
    -   Email 驗證: 1 小時
    -   密碼重置: 30 分鐘
    -   Access Token: 15 分鐘
    -   Refresh Token: 7 天

### 防止列舉攻擊

-   註冊時不透露 username 或 email 是否已存在
-   登入失敗時使用統一的錯誤訊息

### CORS 和 CSRF

-   配置 CORS 限制允許的來源
-   JWT Token 儲存在 localStorage (前端負責)

## Email 服務

系統使用 Nodemailer 發送 Email,支援以下類型:

1. **驗證 Email**: 包含驗證連結
2. **歡迎 Email**: Email 驗證成功後發送
3. **密碼重置 Email**: 包含重置密碼連結

**配置**:

```typescript
// server/src/services/emailService.ts

const transporter = nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || "587"),
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});
```

## 環境變數

認證系統需要以下環境變數:

```bash
# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your-email@example.com
EMAIL_PASS=your-email-password
EMAIL_FROM=noreply@example.com

# Frontend URL (用於 Email 連結)
FRONTEND_URL=http://localhost:5173
```

## 錯誤處理

認證系統使用自訂錯誤類別:

```typescript
// server/src/utils/errors.ts

export class BadRequestError extends Error {
    statusCode = 400;
}

export class UnauthorizedError extends Error {
    statusCode = 401;
}

export class NotFoundError extends Error {
    statusCode = 404;
}
```

**常見錯誤**:

-   `400 Bad Request`: 輸入資料無效
-   `401 Unauthorized`: 認證失敗 (Token 無效或過期)
-   `403 Forbidden`: 權限不足
-   `404 Not Found`: 使用者不存在
-   `500 Internal Server Error`: 伺服器錯誤

## 相關文檔

-   [認證 API](../api/authentication.md) - API 端點詳細說明
-   [User Model](../architecture/data-models.md#user-model) - 資料模型詳細說明
-   [JWT Utils](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/utils/jwtUtils.ts) - JWT 工具函式
-   [Email Service](file:///e:/Project_Repos/KLab/Projects/TradingAgent/server/src/services/emailService.ts) - Email 服務實作

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
