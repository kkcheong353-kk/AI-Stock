// ==================== Local Settings (localStorage) ====================

/**
 * 本地設定介面 (儲存在 localStorage)
 * 這些是純用戶端的 UI 偏好設定
 */
export interface ILocalSettings {
    theme: "light" | "dark" | "system";
    language: "zh-TW" | "en-US";
}

// ==================== User Config (Backend API) ====================

/**
 * 使用者設定介面 (儲存在後端資料庫)
 * 這些設定需要跨設備同步
 */
export interface IUserConfig {
    userId: string;
    defaultMarket: string;
    notifications: {
        email: boolean;
        browser: boolean;
        analysisComplete: boolean;
        errors: boolean;
    };
    autoExportPdf: boolean;
}

// ==================== App Config (Backend API - Admin Only) ====================

export interface IAppConfig {
    virtualModes: {
        market: boolean;
        news: boolean;
        fundamentals: boolean;
        bull: boolean;
        bear: boolean;
        neutral: boolean;
        risky: boolean;
        safe: boolean;
        research_manager: boolean;
        risk_judge: boolean;
        trader: boolean;
    };
    analysisParams: {
        maxDebateRounds: number;
    };
    dataFormats: {
        stock: string;
        indicator: string;
    };
    dataLookback: {
        marketDataMonths: number;
        companyNewsDays: number;
        globalNewsDays: number;
    };
    cache: {
        apiExpiryMs: number;
    };
}

export interface IApiKey {
    _id: string; // MongoDB ID
    provider: string;
    key: string;
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsed?: Date;
    addedAt: Date;
    notes?: string;
}
