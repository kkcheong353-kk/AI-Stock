# Database Schema Design Guidelines

## 概述 (Overview)

本文件定義了使用 MongoDB 和 Mongoose 進行資料庫 Schema 設計的標準和最佳實踐。遵循這些規範可確保：

-   資料一致性和完整性
-   查詢效能最佳化
-   程式碼可維護性
-   團隊協作效率

---

## 技術棧 (Tech Stack)

-   **資料庫**: MongoDB
-   **ODM**: Mongoose
-   **語言**: TypeScript

---

## 命名規範 (Naming Conventions)

### 1. Collection 名稱

-   **格式**: PascalCase 單數形式
-   **範例**: `User`, `Product`, `Order`, `BlogPost`

```typescript
// ✅ 正確
export const User = mongoose.model<IUser>("User", UserSchema);
export const Product = mongoose.model("Product", ProductSchema);

// ❌ 錯誤
export const Users = mongoose.model("users", UserSchema); // 複數形式
export const user = mongoose.model("user", UserSchema); // 小寫
```

### 2. 欄位名稱

-   **格式**: camelCase
-   **布林值**: 使用 `is`, `has`, `should` 前綴
-   **時間戳記**: 使用 `At` 後綴
-   **關聯欄位**: 使用 `Id` 後綴（如 `userId`, `productId`）

```typescript
// ✅ 正確
{
    userId: ObjectId,
    firstName: String,
    isActive: Boolean,
    hasPermission: Boolean,
    createdAt: Date,
    publishedAt: Date,
    deletedAt: Date
}

// ❌ 錯誤
{
    user_id: ObjectId,          // snake_case
    FirstName: String,          // PascalCase
    active: Boolean,            // 缺少 is 前綴
    create_time: Date           // snake_case + 非標準後綴
}
```

---

## Schema 結構標準 (Schema Structure Standards)

### 1. TypeScript Interface（條件式）

**何時需要定義 Interface**：

✅ **需要定義**的情況：

-   Model 有 **custom methods**（如 `comparePassword`, `generateToken`）
-   需要在多處使用**明確型別標註**
-   有複雜的**嵌套結構**需要型別檢查

❌ **不需要定義**的情況：

-   Model 只是純資料容器（僅 CRUD 操作）
-   Mongoose 的自動型別推斷已足夠
-   Schema 結構簡單且穩定

**範例：需要 Interface（有 custom methods）**

```typescript
import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcrypt";

// ✅ 因為有 custom methods，所以定義 Interface
export interface IUser extends Document {
    username: string;
    email: string;
    password: string;
    role: "admin" | "user";
    createdAt: Date;
    updatedAt: Date;

    // Custom Methods
    comparePassword(password: string): Promise<boolean>;
    generateAuthToken(): string;
}

const UserSchema: Schema = new Schema(
    {
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true },
        password: { type: String, required: true },
        role: { type: String, enum: ["admin", "user"], default: "user" },
    },
    { timestamps: true }
);

// 實作 methods
UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password!);
};

UserSchema.methods.generateAuthToken = function (): string {
    // 實作邏輯
    return "token";
};

export const User = mongoose.model<IUser>("User", UserSchema);
```

**範例：不需要 Interface（純資料 Model）**

```typescript
import mongoose from "mongoose";

// ❌ 不需要定義 Interface，因為只是純資料容器
export const ProductSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        price: { type: Number, required: true },
        description: { type: String },
        inStock: { type: Boolean, default: true },
    },
    { timestamps: true }
);

// 直接 export model，不需要泛型參數
export const Product = mongoose.model("Product", ProductSchema);
```

### 2. Schema 定義標準格式

```typescript
const SchemaName: Schema = new Schema(
    {
        // 欄位定義
        fieldName: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true },
        status: { type: String, enum: ["active", "inactive"], default: "active" },
    },
    {
        // Schema 選項
        timestamps: true, // 自動管理 createdAt, updatedAt
        collection: "custom_collection_name", // 可選：自訂 collection 名稱
    }
);
```

---

## 欄位類型規範 (Field Type Standards)

### 1. 主鍵與外鍵

```typescript
// ✅ 使用 ObjectId 作為關聯欄位
userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true }

// ✅ 使用自訂字串 ID（業務需求）
orderId: { type: String, required: true, unique: true }

// ✅ 可選的關聯欄位
authorId: { type: Schema.Types.ObjectId, ref: "User", default: null }
```

### 2. 字串欄位

```typescript
// 基本字串
username: { type: String, required: true, trim: true }

// Email（自動轉小寫）
email: { type: String, required: true, lowercase: true, trim: true }

// 列舉值
status: {
    type: String,
    enum: ["pending", "processing", "completed", "failed"],
    default: "pending"
}

// 有長度限制的字串
title: { type: String, required: true, maxlength: 200 }
```

### 3. 數值欄位

```typescript
// 基本數值
quantity: { type: Number, required: true, default: 0 }

// 有範圍限制
rating: { type: Number, min: 1, max: 5 }
percentage: { type: Number, min: 0, max: 100, default: 0 }

// 價格（使用 Number，單位為最小貨幣單位）
priceInCents: { type: Number, required: true, min: 0 }
```

### 4. 日期欄位

```typescript
// 標準日期
publishedAt: { type: Date, required: true }

// 可選日期（使用 null 作為預設值）
deletedAt: { type: Date, default: null }
expiresAt: { type: Date }
```

### 5. 布林欄位

```typescript
// 布林值（明確預設值）
isActive: { type: Boolean, default: true }
isVerified: { type: Boolean, default: false }
isDeleted: { type: Boolean, default: false, index: true }
```

### 6. 嵌套物件

```typescript
// 固定結構的嵌套物件
address: {
    street: { type: String },
    city: { type: String },
    country: { type: String },
    postalCode: { type: String }
}

// 動態結構（使用 Mixed）
metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
settings: { type: mongoose.Schema.Types.Mixed }
```

### 7. 陣列欄位

```typescript
// 字串陣列
tags: [{ type: String }]
categories: { type: [String], default: [] }

// ObjectId 陣列
favoriteIds: [{ type: Schema.Types.ObjectId, ref: "Product" }]

// 嵌套文件陣列
items: [{
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true }
}]
```

---

## 索引策略 (Indexing Strategy)

### 1. 單一欄位索引

```typescript
// 經常查詢的欄位
userId: { type: Schema.Types.ObjectId, ref: "User", index: true }
email: { type: String, required: true, unique: true }  // unique 自動建立索引
status: { type: String, default: "active", index: true }
```

### 2. 複合索引

```typescript
// 在 Schema 定義後添加
OrderSchema.index({ userId: 1, createdAt: -1 }); // 查詢特定用戶的訂單並按時間排序
ProductSchema.index({ category: 1, price: 1 }); // 按類別和價格查詢
```

### 3. 唯一索引

```typescript
// 單一欄位唯一索引
username: { type: String, required: true, unique: true }
email: { type: String, required: true, unique: true }

// 複合唯一索引
ProductSchema.index({ sku: 1, warehouseId: 1 }, { unique: true });
```

### 索引設計原則

-   ✅ 為經常查詢的欄位建立索引
-   ✅ 為排序欄位建立索引（如 `createdAt`）
-   ✅ 複合索引的順序：等值查詢 → 範圍查詢 → 排序
-   ✅ 為外鍵欄位建立索引以加速 JOIN 操作
-   ❌ 避免過多索引（影響寫入效能）
-   ❌ 避免對低基數欄位建立索引（如布林值，除非查詢頻繁）

---

## 時間戳記管理 (Timestamp Management)

### 1. 自動時間戳記（推薦）

```typescript
const Schema = new mongoose.Schema(
    {
        /* 欄位定義 */
    },
    { timestamps: true } // 自動添加 createdAt, updatedAt
);
```

### 2. 自訂時間戳記欄位

```typescript
{
    publishedAt: { type: Date },
    lastLoginAt: { type: Date },
    expiredAt: { type: Date }
}
```

### 3. 軟刪除模式

```typescript
{
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null }
}

// 查詢時過濾已刪除資料
const activeItems = await Model.find({ isDeleted: false });

// 軟刪除操作
await Model.updateOne({ _id: itemId }, {
    isDeleted: true,
    deletedAt: new Date()
});
```

---

## Schema 方法與中介軟體 (Methods & Middleware)

### 1. Instance Methods

```typescript
// 在 Interface 中定義
export interface IUser extends Document {
    comparePassword(password: string): Promise<boolean>;
    getPublicProfile(): object;
}

// 在 Schema 中實作
UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password!);
};

UserSchema.methods.getPublicProfile = function (): object {
    return {
        id: this._id,
        username: this.username,
        email: this.email,
    };
};
```

### 2. Static Methods

```typescript
// 在 Interface 中定義
export interface IUserModel extends Model<IUser> {
    findByEmail(email: string): Promise<IUser | null>;
}

// 在 Schema 中實作
UserSchema.statics.findByEmail = function (email: string) {
    return this.findOne({ email: email.toLowerCase() });
};

// Export 時使用
export const User = mongoose.model<IUser, IUserModel>("User", UserSchema);
```

### 3. Pre-save Hooks

```typescript
// 密碼加密
UserSchema.pre<IUser>("save", async function (next) {
    if (!this.isModified("password")) return next();

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password!, salt);
    next();
});

// 自動更新時間戳記（如果未使用 timestamps: true）
Schema.pre("save", function (next) {
    if (this.isNew) {
        this.createdAt = new Date();
    }
    this.updatedAt = new Date();
    next();
});
```

### 4. Post Hooks

```typescript
// 刪除後清理關聯資料
UserSchema.post("remove", async function (doc) {
    await Order.deleteMany({ userId: doc._id });
});
```

---

## 關聯設計 (Relationship Design)

### 1. 一對多關聯（引用）

```typescript
// Parent (User)
export interface IUser extends Document {
    _id: ObjectId;
    username: string;
}

// Child (Post) - 儲存 Parent 的 ID
{
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, required: true }
}

// 查詢時 Populate
const post = await Post.findOne({ _id: postId })
    .populate("userId", "username email");
```

### 2. 多對多關聯（嵌入式）

```typescript
// 使用陣列儲存關聯 ID
{
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    favoriteProductIds: [{ type: Schema.Types.ObjectId, ref: "Product" }]
}

// 查詢時 Populate
const user = await User.findById(userId)
    .populate("favoriteProductIds");
```

### 3. 嵌入式文件（一對少）

```typescript
// 當子文件數量少且不需要獨立查詢時使用
{
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    addresses: [{
        type: { type: String, enum: ["home", "work"], required: true },
        street: { type: String, required: true },
        city: { type: String, required: true },
        isDefault: { type: Boolean, default: false }
    }]
}
```

---

## 資料驗證 (Data Validation)

### 1. 必填欄位

```typescript
username: { type: String, required: true }
email: { type: String, required: [true, "Email is required"] }  // 自訂錯誤訊息
```

### 2. 列舉驗證

```typescript
status: {
    type: String,
    required: true,
    enum: ["pending", "approved", "rejected"],
    default: "pending"
}

// 使用 TypeScript enum
import { UserRole } from "@/types";

role: {
    type: String,
    required: true,
    enum: Object.values(UserRole),
    default: UserRole.USER
}
```

### 3. 範圍驗證

```typescript
age: { type: Number, min: 0, max: 150 }
rating: { type: Number, min: 1, max: 5 }
percentage: { type: Number, min: 0, max: 100 }
```

### 4. 長度驗證

```typescript
username: { type: String, required: true, minlength: 3, maxlength: 30 }
bio: { type: String, maxlength: 500 }
```

### 5. 自訂驗證

```typescript
email: {
    type: String,
    required: true,
    validate: {
        validator: (v: string) => /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(v),
        message: "Invalid email format"
    }
}

// 非同步驗證
username: {
    type: String,
    required: true,
    validate: {
        validator: async function(v: string) {
            const count = await mongoose.models.User.countDocuments({ username: v });
            return count === 0;
        },
        message: "Username already exists"
    }
}
```

---

## 效能最佳化 (Performance Optimization)

### 1. 選擇性欄位查詢

```typescript
// ✅ 只查詢需要的欄位
const user = await User.findById(userId).select("username email");
const user = await User.findById(userId).select("-password"); // 排除敏感欄位

// ❌ 避免查詢所有欄位
const user = await User.findById(userId);
```

### 2. Lean Queries

```typescript
// ✅ 不需要 Mongoose 功能時使用 lean()
const users = await User.find({ isActive: true }).lean(); // 返回純 JavaScript 物件

// ❌ 預設會返回完整的 Mongoose Document（包含 methods、virtuals 等）
const users = await User.find({ isActive: true });
```

### 3. 批次查詢

```typescript
// ✅ 使用 $in 批次查詢
const products = await Product.find({ _id: { $in: productIds } });

// ❌ 避免迴圈查詢
for (const id of productIds) {
    const product = await Product.findById(id); // N+1 問題
}
```

### 4. 限制 Populate 深度

```typescript
// ✅ 只 populate 需要的欄位
const order = await Order.findById(orderId).populate("userId", "username email").populate("items.productId", "name price");

// ❌ 避免過深的 populate
const order = await Order.findById(orderId).populate({
    path: "userId",
    populate: {
        path: "companyId",
        populate: { path: "industryId" }, // 太深了
    },
});
```

---

## Schema 檔案結構 (File Structure)

### 有 Custom Methods 的 Model

```typescript
// 1. Imports
import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcrypt";

// 2. TypeScript Interface（有 methods 才需要）
export interface IUser extends Document {
    username: string;
    email: string;
    password: string;
    role: "admin" | "user";

    // Custom Methods
    comparePassword(password: string): Promise<boolean>;
}

// 3. Schema 定義
const UserSchema: Schema = new Schema(
    {
        username: { type: String, required: true, unique: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true },
        password: { type: String, required: true },
        role: { type: String, enum: ["admin", "user"], default: "user" },
    },
    { timestamps: true }
);

// 4. 索引定義
UserSchema.index({ email: 1 });
UserSchema.index({ username: 1 });

// 5. Methods & Middleware
UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password!);
};

UserSchema.pre<IUser>("save", async function (next) {
    if (!this.isModified("password")) return next();
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password!, salt);
    next();
});

// 6. Model Export（使用泛型）
export const User = mongoose.model<IUser>("User", UserSchema);
```

### 純資料 Model

```typescript
// 1. Imports
import mongoose from "mongoose";

// 2. Schema 定義（不需要 Interface）
export const ProductSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        sku: { type: String, required: true, unique: true },
        price: { type: Number, required: true, min: 0 },
        description: { type: String },
        inStock: { type: Boolean, default: true },
        categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    },
    { timestamps: true }
);

// 3. 索引定義
ProductSchema.index({ sku: 1 });
ProductSchema.index({ categoryId: 1, price: 1 });

// 4. Model Export（不使用泛型）
export const Product = mongoose.model("Product", ProductSchema);
```

---

## 檢查清單 (Checklist)

新增或修改 Schema 時，請確認：

-   [ ] 如果有 custom methods，已定義 TypeScript Interface 並繼承 `Document`
-   [ ] 如果只是純資料模型，不需要定義 Interface
-   [ ] Collection 名稱使用 PascalCase 單數形式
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
-   [ ] 避免過深的嵌套結構
-   [ ] 考慮查詢模式來設計索引

---

## 參考資料 (References)

-   [Mongoose Documentation](https://mongoosejs.com/docs/guide.html)
-   [MongoDB Indexing Best Practices](https://www.mongodb.com/docs/manual/indexes/)
-   [MongoDB Schema Design Patterns](https://www.mongodb.com/blog/post/building-with-patterns-a-summary)

---

## 版本歷史

| 版本 | 日期       | 說明     | 作者 |
| ---- | ---------- | -------- | ---- |
| 1.0  | 2025-12-10 | 初始版本 | -    |
