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
        marketingUpdates: boolean;
    };
    autoExportPdf: boolean;
}

// ==================== App Config (Backend API - Admin Only) ====================

export interface ILLMApiKeyConfig {
    _id?: string;
    key: string;
    provider: "google" | "deepseek" | "openai" | "anthropic";
    model: string;
    llmConfig?: {
        temperature?: number;
        maxOutputTokens?: number;
    };
    roles: ("quick" | "deep")[];
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: string; // ISO Date string
    lastResetAt?: string; // ISO Date string
    errorCount: number;
    notes?: string;
}

export interface IDataApiKeyConfig {
    _id?: string;
    key: string;
    provider: "alphaVantage" | "yahooFinance";
    isActive: boolean;
    usageCount: number;
    dailyLimit?: number;
    lastUsedAt?: string; // ISO Date string
    lastResetAt?: string; // ISO Date string
    errorCount: number;
    notes?: string;
}

export interface IAppConfig {
    _id?: string;
    apiKeys: {
        llm: ILLMApiKeyConfig[];
        data: IDataApiKeyConfig[];
    };
    llmRoleDefaults: {
        quick: {
            temperature: number;
            maxOutputTokens: number;
        };
        deep: {
            temperature: number;
            maxOutputTokens: number;
        };
    };
    virtualModes: {
        market: boolean;
        news: boolean;
        fundamentals: boolean;
        bull: boolean;
        bear: boolean;
        researchManager: boolean;
        trader: boolean;
        risky: boolean;
        safe: boolean;
        neutral: boolean;
        riskJudge: boolean;
    };
    analysisParams: {
        maxDebateRounds: number;
        maxRiskDebateRounds: number;
        marketDataLookbackMonths: number;
        companyNewsLookbackDays: number;
        globalNewsLookbackDays: number;
        googleNewsMaxPages: number;
    };
    dataFormats: {
        stock: "json" | "csv";
        indicator: "json" | "csv";
        news: "json" | "csv";
        fundamentals: "json" | "csv";
    };
    cacheSettings: {
        usePhaseSeparation: boolean;
        apiCacheExpiryMs: number;
    };
    serverSettings: {
        alphaApiBaseUrl: string;
    };
    version: number;
    createdAt?: string;
    updatedAt?: string;
}
