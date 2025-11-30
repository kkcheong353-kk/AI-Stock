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
        defaultLlmModel: string;
        temperature: number;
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
        analysisExpiryMs: number;
    };
}

export interface IApiKey {
    provider: string;
    key: string;
    isActive: boolean;
    usageCount: number;
    lastUsed?: Date;
    addedAt: Date;
    notes?: string;
}

export interface IUserConfig {
    userId: string;
    theme: "light" | "dark" | "system";
    language: "zh-TW" | "en-US";
    defaultMarket: string;
    notifications: {
        email: boolean;
        browser: boolean;
    };
    autoExportPdf: boolean;
}
