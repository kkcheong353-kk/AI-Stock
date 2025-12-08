# 認證 API

## POST /api/auth/register

註冊新使用者

**請求**:

```json
{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123",
    "displayName": "John Doe",
    "tel": "+886912345678"
}
```

**回應**:

```json
{
    "success": true,
    "data": {
        "user": {
            "id": "507f1f77bcf86cd799439011",
            "username": "johndoe",
            "email": "john@example.com",
            "displayName": "John Doe",
            "role": "user",
            "isEmailVerified": false
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
}
```

## POST /api/auth/login

使用者登入

**請求**:

```json
{
    "identifier": "johndoe", // username 或 email
    "password": "password123"
}
```

**回應**: 同註冊

## GET /api/auth/verify-email/:token

驗證 Email

**參數**: `token` - Email 驗證 Token

**回應**:

```json
{
    "success": true,
    "data": {
        "message": "Email verified successfully"
    }
}
```

## POST /api/auth/forgot-password

請求重置密碼

**請求**:

```json
{
    "email": "john@example.com"
}
```

## POST /api/auth/reset-password/:token

重置密碼

**請求**:

```json
{
    "password": "newpassword123"
}
```

## GET /api/auth/me

取得目前使用者資訊 (需認證)

**回應**:

```json
{
    "success": true,
    "data": {
        "id": "507f1f77bcf86cd799439011",
        "username": "johndoe",
        "email": "john@example.com",
        "displayName": "John Doe",
        "role": "user",
        "isEmailVerified": true
    }
}
```

## PUT /api/auth/profile

更新使用者資料 (需認證)

**請求**:

```json
{
    "displayName": "John Smith",
    "tel": "+886987654321"
}
```

相關文檔: [認證系統](../features/authentication.md)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
