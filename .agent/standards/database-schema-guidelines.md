# Database Schema Design Guidelines

## 概述 (Overview)

本文件定義了 TradingAgent 專案中 MongoDB/Mongoose 資料庫 Schema 的設計標準和最佳實踐。所有 Model 定義必須遵循此規範，以確保資料一致性、查詢效能和可維護性。

---

## 技術棧 (Tech Stack)

-   **資料庫**: MongoDB
-   **ODM**: Mongoose
-   **語言**: TypeScript

---

## 命名規範 (Naming Conventions)

### 1. Collection 名稱

-   **格式**: PascalCase 單數形式
-   **範例**: `User`, `AnalysisRequest`, `AnalysisReport`

```typescript
// ✅ 正確
export const User = mongoose.model<IUser>("User", UserSchema);

// ❌ 錯誤
export const Users = mongoose.model("users", UserSchema);
```

### 2. 欄位名稱

-   **格式**: camelCase
-   **布林值**: 使用 `is`, `has`, `should` 前綴
-   **時間戳記**: 使用 `At` 後綴

```typescript
// ✅ 正確
{
    userId: ObjectId,
    isEmailVerified: Boolean,
    createdAt: Date,
    deletedAt: Date
}

// ❌ 錯誤
{
    user_id: ObjectId,
    email_verified: Boolean,
    create_time: Date
}
```

---

## Schema 結構標準 (Schema Structure Standards)

### 1. TypeScript Interface（條件式）

**何時需要定義 Interface**：

✅ **需要定義**的情況：

-   Model 有 **custom methods**（如 `comparePassword`, `generateToken`）
-   需要在多處使用**明確型別標註**（如複雜的函數參數）
-   有複雜的**嵌套結構**需要型別檢查

❌ **不需要定義**的情況：

-   Model 只是純資料容器（僅 CRUD 操作）
-   Mongoose 的自動型別推斷已足夠
-   Schema 結構簡單且穩定

**範例：需要 Interface（User Model）**

```typescript
import mongoose, { Schema, Document } from "mongoose";

// ✅ 因為有 custom methods，所以定義 Interface
export interface IUser extends Document {
    username: string;
    email: string;
    role: "admin" | "user";
    createdAt: Date;
    updatedAt: Date;

    // Custom Methods
    comparePassword(password: string): Promise<boolean>;
    generateEmailVerificationToken(): string;
}

const UserSchema: Schema = new Schema({
    /* ... */
});

// 實作 methods
UserSchema.methods.comparePassword = async function (password: string) {
    return bcrypt.compare(password, this.password!);
};

export const User = mongoose.model<IUser>("User", UserSchema);
```

**範例：不需要 Interface（純資料 Model）**

```typescript
import mongoose, { Schema } from "mongoose";

// ❌ 不需要定義 Interface，因為只是純資料容器
export const AnalysisReportSchema = new mongoose.Schema(
    {
        ticker: { type: String, required: true },
        content: { type: String, required: true },
        // ... 其他欄位
    },
    { timestamps: true }
);

// 直接 export model，不需要泛型參數
export const AnalysisReport = mongoose.model("AnalysisReport", AnalysisReportSchema);
```

### 2. Schema 定義

```typescript
const UserSchema: Schema = new Schema(
    {
        // 欄位定義
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true },
        role: { type: String, enum: ["admin", "user"], default: "user" },
    },
    {
        // Schema 選項
        timestamps: true, // 自動管理 createdAt, updatedAt
    }
);
```

---

## 欄位類型規範 (Field Type Standards)

### 1. 主鍵與外鍵

```typescript
// ✅ 使用 ObjectId 作為關聯欄位
userId: { type: Schema.Types.ObjectId, ref: "User", index: true }

// ✅ 使用自訂字串 ID（業務需求）
requestId: { type: String, required: true, unique: true }
```

### 2. 字串欄位

```typescript
// 基本字串
username: { type: String, required: true, trim: true }

// Email（自動轉小寫）
email: { type: String, required: true, lowercase: true, trim: true }

// 列舉值
status: { type: String, enum: ["pending", "processing", "completed", "failed"], default: "pending" }
```

### 3. 數值欄位

```typescript
// 基本數值
progress: { type: Number, default: 0 }

// 有範圍限制
riskLevel: { type: Number, min: 0, max: 100, default: null }
```

### 4. 日期欄位

```typescript
// 標準日期
tradingDate: { type: Date, required: true }

// 可選日期（使用 null 作為預設值）
deletedAt: { type: Date, default: null }
```

### 5. 布林欄位

```typescript
// 布林值（明確預設值）
isEmailVerified: { type: Boolean, default: false }
isDeleted: { type: Boolean, default: false, index: true }
```

### 6. 嵌套物件

```typescript
// 固定結構的嵌套物件
tokenUsage: {
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 }
}

// 動態結構（使用 Mixed）
rawData: { type: mongoose.Schema.Types.Mixed, default: {} }
```

### 7. 陣列欄位

```typescript
// 嵌套文件陣列
workflow: [
    {
        id: { type: String, required: true },
        status: { type: String },
        reportId: { type: Schema.Types.ObjectId, ref: "AnalysisReport", default: null },
    },
];
```

---

## 索引策略 (Indexing Strategy)

### 1. 單一欄位索引

```typescript
// 經常查詢的欄位
userId: { type: Schema.Types.ObjectId, ref: "User", index: true }
status: { type: String, required: true, default: "pending", index: true }
```

### 2. 複合索引

```typescript
// 在 Schema 定義後添加
AnalysisRequestSchema.index({ userId: 1, createdAt: -1 });
AnalysisRequestSchema.index({ ticker: 1, tradingDate: 1, marketType: 1 });
```

### 3. 唯一索引

```typescript
// 在欄位定義中設定
username: { type: String, required: true, unique: true }
email: { type: String, required: true, unique: true }
```

### 索引設計原則

-   ✅ 為經常查詢的欄位建立索引
-   ✅ 為排序欄位建立索引（如 `createdAt`）
-   ✅ 複合索引的順序：等值查詢 → 範圍查詢 → 排序
-   ❌ 避免過多索引（影響寫入效能）
-   ❌ 避免對低基數欄位建立索引（如布林值）

---

## 時間戳記管理 (Timestamp Management)

### 1. 自動時間戳記

```typescript
const Schema = new mongoose.Schema(
    {
        /* 欄位定義 */
    },
    { timestamps: true } // 自動添加 createdAt, updatedAt
);
```

### 2. 軟刪除模式

```typescript
{
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null }
}

// 查詢時過濾已刪除資料
const requests = await AnalysisRequest.find({ isDeleted: false });
```

---

## Schema 方法與中介軟體 (Methods & Middleware)

### 1. Instance Methods

```typescript
// 在 Interface 中定義
export interface IUser extends Document {
    comparePassword(password: string): Promise<boolean>;
}

// 在 Schema 中實作
UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password!);
};
```

### 2. Pre-save Hooks

```typescript
// 密碼加密
UserSchema.pre<IUser>("save", async function (next) {
    if (!this.isModified("password")) return next();

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password!, salt);
    next();
});
```

---

## 關聯設計 (Relationship Design)

### 1. 一對多關聯

```typescript
// Parent (User)
export interface IUser extends Document {
    _id: ObjectId;
    username: string;
}

// Child (AnalysisRequest)
{
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true }
}

// 查詢時 Populate
const request = await AnalysisRequest.findOne({ requestId })
    .populate("userId", "username email");
```

### 2. 多對多關聯（嵌入式）

```typescript
// 在 AnalysisRequest 中嵌入 workflow 陣列
workflow: [
    {
        reportId: { type: Schema.Types.ObjectId, ref: "AnalysisReport", default: null },
    },
];
```

---

## 資料驗證 (Data Validation)

### 1. 必填欄位

```typescript
username: { type: String, required: true }
```

### 2. 列舉驗證

```typescript
import { MarketType } from "@/types";

marketType: {
    type: String,
    required: true,
    enum: Object.values(MarketType)
}
```

### 3. 範圍驗證

```typescript
riskLevel: { type: Number, min: 0, max: 100 }
```

### 4. 自訂驗證

```typescript
email: {
    type: String,
    required: true,
    validate: {
        validator: (v: string) => /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(v),
        message: "Invalid email format"
    }
}
```

---

## 效能最佳化 (Performance Optimization)

### 1. 選擇性欄位查詢

```typescript
// ✅ 只查詢需要的欄位
const user = await User.findById(userId).select("-password");

// ❌ 避免查詢所有欄位
const user = await User.findById(userId);
```

### 2. Lean Queries

```typescript
// ✅ 不需要 Mongoose 功能時使用 lean()
const requests = await AnalysisRequest.find({ userId }).lean();

// ❌ 預設會返回完整的 Mongoose Document
const requests = await AnalysisRequest.find({ userId });
```

### 3. 批次查詢

```typescript
// ✅ 使用 $in 批次查詢
const reports = await AnalysisReport.find({ _id: { $in: reportIds } });

// ❌ 避免迴圈查詢
for (const id of reportIds) {
    const report = await AnalysisReport.findById(id);
}
```

---

## Schema 檔案結構 (File Structure)

### 有 Custom Methods 的 Model

```typescript
// 1. Imports
import mongoose, { Schema, Document } from "mongoose";

// 2. TypeScript Interface（有 methods 才需要）
export interface IUser extends Document {
    username: string;
    email: string;
    comparePassword(password: string): Promise<boolean>;
}

// 3. Schema 定義
const UserSchema: Schema = new Schema(
    {
        /* ... */
    },
    { timestamps: true }
);

// 4. 索引定義
UserSchema.index({ email: 1 });

// 5. Methods & Middleware
UserSchema.methods.comparePassword = async function (password: string) {
    return bcrypt.compare(password, this.password!);
};

// 6. Model Export（使用泛型）
export const User = mongoose.model<IUser>("User", UserSchema);
```

### 純資料 Model

```typescript
// 1. Imports
import mongoose from "mongoose";
import { MarketType } from "@/types";

// 2. Schema 定義（不需要 Interface）
export const AnalysisReportSchema = new mongoose.Schema(
    {
        ticker: { type: String, required: true },
        marketType: { type: String, required: true, enum: Object.values(MarketType) },
        // ... 其他欄位
    },
    { timestamps: true }
);

// 3. 索引定義
AnalysisReportSchema.index({ ticker: 1, tradingDate: 1 });

// 4. Model Export（不使用泛型）
export const AnalysisReport = mongoose.model("AnalysisReport", AnalysisReportSchema);
```

---

## 檢查清單 (Checklist)

新增或修改 Schema 時，請確認：

-   [ ] 如果有 custom methods，已定義 TypeScript Interface 並繼承 `Document`
-   [ ] 如果只是純資料模型，不需要定義 Interface
-   [ ] 欄位命名使用 camelCase
-   [ ] 必填欄位標記 `required: true`
-   [ ] 列舉欄位使用 `enum` 驗證
-   [ ] 字串欄位適當使用 `trim`, `lowercase`
-   [ ] 布林欄位有明確的 `default` 值
-   [ ] 啟用 `timestamps: true` 自動管理時間戳記
-   [ ] 為經常查詢的欄位建立索引
-   [ ] 外鍵欄位使用 `Schema.Types.ObjectId` 並設定 `ref`
-   [ ] 軟刪除使用 `isDeleted` + `deletedAt` 模式
-   [ ] 敏感欄位（如密碼）使用 pre-save hook 加密

---

## 參考資料 (References)

-   [Mongoose Documentation](https://mongoosejs.com/docs/guide.html)
-   [MongoDB Indexing Best Practices](https://www.mongodb.com/docs/manual/indexes/)
-   專案現有 Models: [`User.ts`](../server/src/models/User.ts), [`AnalysisRequest.ts`](../server/src/models/AnalysisRequest.ts), [`AnalysisReport.ts`](../server/src/models/AnalysisReport.ts)

## 版本歷史

| 版本 | 日期 | 說明 | 作者 |
|------|------|------|------|
| 1.0 | 2025-12-09 | 初始版本 | - |
