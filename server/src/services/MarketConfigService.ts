import { MarketSettings, IMarketConfig, IMarketSettings } from "../models/MarketSettings";

/**
 * 市場配置服務
 *
 * 負責:
 * 1. 從資料庫讀取市場配置
 * 2. 實現記憶體快取機制
 * 3. 提供快取更新介面
 * 4. 提供市場配置查詢 API
 */
class MarketConfigService {
    private cache: Map<string, IMarketConfig> | null = null;
    private allMarkets: IMarketConfig[] = [];
    private cacheTimestamp: number = 0;

    /**
     * 初始化快取
     * 從資料庫載入所有市場配置到記憶體
     */
    private async initializeCache(): Promise<void> {
        console.log("🔄 初始化市場配置快取...");

        try {
            const settings = await MarketSettings.findOne();

            if (!settings || !settings.markets || settings.markets.length === 0) {
                console.warn("⚠️  資料庫中沒有市場配置,快取將為空");
                this.cache = new Map();
                this.allMarkets = [];
                this.cacheTimestamp = Date.now();
                return;
            }

            // 建立 Map 快取
            this.cache = new Map();
            this.allMarkets = settings.markets;

            for (const market of settings.markets) {
                this.cache.set(market.code.toUpperCase(), market);
                // 也為別名建立索引
                if (market.aliases && market.aliases.length > 0) {
                    for (const alias of market.aliases) {
                        this.cache.set(alias.toUpperCase(), market);
                    }
                }
            }

            this.cacheTimestamp = Date.now();
            console.log(`✅ 市場配置快取初始化完成,共載入 ${settings.markets.length} 個市場`);
            console.log(`📋 市場列表: ${settings.markets.map((m) => m.code).join(", ")}`);
        } catch (error) {
            console.error("❌ 初始化市場配置快取失敗:", error);
            // 初始化為空快取,避免後續查詢失敗
            this.cache = new Map();
            this.allMarkets = [];
            this.cacheTimestamp = Date.now();
            throw error;
        }
    }

    /**
     * 確保快取已初始化
     */
    private async ensureCacheInitialized(): Promise<void> {
        if (this.cache === null) {
            await this.initializeCache();
        }
    }

    /**
     * 刷新快取
     * 當 Admin 更新市場設定時呼叫
     */
    async refreshCache(): Promise<void> {
        console.log("🔄 刷新市場配置快取...");
        this.cache = null; // 清空快取
        await this.initializeCache();
    }

    /**
     * 取得所有市場配置
     */
    async getAllMarkets(): Promise<IMarketConfig[]> {
        await this.ensureCacheInitialized();
        return this.allMarkets;
    }

    /**
     * 取得所有啟用的市場
     */
    async getEnabledMarkets(): Promise<IMarketConfig[]> {
        await this.ensureCacheInitialized();
        return this.allMarkets.filter((m) => m.enabled);
    }

    /**
     * 根據 code 取得市場配置
     * @param code 市場代碼 (e.g., "US", "HK", "CN")
     * @returns 市場配置,如果不存在則返回 null
     */
    async getMarketByCode(code: string): Promise<IMarketConfig | null> {
        await this.ensureCacheInitialized();

        const market = this.cache!.get(code.toUpperCase());
        return market || null;
    }

    /**
     * 取得市場特性 (用於 helpers.ts 的 getMarketPhase)
     * @param code 市場代碼
     * @returns 市場特性,包含 timezone, tradingHours, is24x7
     */
    async getMarketCharacteristics(code: string): Promise<{
        timezone: string;
        preMarketStart?: string;
        marketOpen: string;
        marketClose: string;
        postMarketEnd?: string;
        is24x7: boolean;
    } | null> {
        const market = await this.getMarketByCode(code);

        if (!market) {
            return null;
        }

        return {
            timezone: market.tradingHours.timezone,
            preMarketStart: market.tradingHours.preMarketStart,
            marketOpen: market.tradingHours.open,
            marketClose: market.tradingHours.close,
            postMarketEnd: market.tradingHours.postMarketEnd,
            is24x7: market.is24x7,
        };
    }

    /**
     * 檢查市場是否存在且啟用
     * @param code 市場代碼
     */
    async isMarketEnabled(code: string): Promise<boolean> {
        const market = await this.getMarketByCode(code);
        return market !== null && market.enabled;
    }

    /**
     * 取得快取統計資訊 (用於監控和除錯)
     */
    getCacheStats(): {
        isInitialized: boolean;
        marketCount: number;
        cacheSize: number;
        cacheAge: number;
    } {
        return {
            isInitialized: this.cache !== null,
            marketCount: this.allMarkets.length,
            cacheSize: this.cache?.size || 0,
            cacheAge: this.cache !== null ? Date.now() - this.cacheTimestamp : 0,
        };
    }
    /**
     * 確保市場設定存在，如果不存在則建立預設值
     * @returns 市場設定文檔
     */
    async ensureDefaultSettings(): Promise<IMarketSettings> {
        let settings = await MarketSettings.findOne();
        if (!settings) {
            console.log("⚠️ 市場配置不存在，正在建立預設配置...");
            settings = new MarketSettings({
                markets: [
                    {
                        code: "US",
                        name: "美股",
                        nameEn: "US Stock",
                        enabled: true,
                        priority: 1,
                        aliases: [],
                        tradingHours: {
                            open: "09:30",
                            close: "16:00",
                            timezone: "America/New_York",
                            preMarketStart: "08:30",
                            postMarketEnd: "18:00",
                        },
                        currency: "USD",
                        exchanges: ["NASDAQ", "NYSE"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: "",
                            validationPattern: "^[A-Z]{1,5}$",
                            validationMessage: "Invalid US stock symbol format (e.g., AAPL)",
                            example: "AAPL",
                        },
                        uiConfig: {
                            severity: "success",
                        },
                    },
                    {
                        code: "HK",
                        name: "港股",
                        nameEn: "Hong Kong Stock",
                        enabled: true,
                        priority: 2,
                        aliases: [],
                        tradingHours: {
                            open: "09:30",
                            close: "16:00",
                            timezone: "Asia/Hong_Kong",
                            preMarketStart: "08:30",
                            postMarketEnd: "18:00",
                        },
                        currency: "HKD",
                        exchanges: ["HKEX"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: ".HK",
                            validationPattern: "^\\d{1,5}(\\.HK)?$",
                            validationMessage: "Invalid HK stock symbol format (e.g., 00700)",
                            example: "00700",
                        },
                        uiConfig: {
                            severity: "warning",
                        },
                    },
                    {
                        code: "CN",
                        name: "陸股",
                        nameEn: "China Stock",
                        enabled: true,
                        priority: 3,
                        aliases: ["SHH", "SZSE"],
                        tradingHours: {
                            open: "09:30",
                            close: "15:00",
                            timezone: "Asia/Shanghai",
                            preMarketStart: "08:30",
                            postMarketEnd: "17:00",
                        },
                        currency: "CNY",
                        exchanges: ["SSE", "SZSE"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: ".SS",
                            validationPattern: "^\\d{6}(\\.(SS|SZ))?$",
                            validationMessage: "Invalid CN stock symbol format (e.g., 600519)",
                            example: "600519",
                        },
                        uiConfig: {
                            severity: "secondary",
                        },
                    },
                    {
                        code: "TW",
                        name: "台股",
                        nameEn: "Taiwan Stock",
                        enabled: true,
                        priority: 4,
                        aliases: [],
                        tradingHours: {
                            open: "09:00",
                            close: "13:30",
                            timezone: "Asia/Taipei",
                            preMarketStart: "08:00",
                            postMarketEnd: "15:30",
                        },
                        currency: "TWD",
                        exchanges: ["TWSE"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: ".TW",
                            validationPattern: "^\\d{4}(\\.TW)?$",
                            validationMessage: "Invalid TW stock symbol format (e.g., 2330)",
                            example: "2330",
                        },
                        uiConfig: {
                            severity: "info",
                        },
                    },
                    {
                        code: "JP",
                        name: "日股",
                        nameEn: "Japan Stock",
                        enabled: true,
                        priority: 5,
                        aliases: [],
                        tradingHours: {
                            open: "09:00",
                            close: "15:00",
                            timezone: "Asia/Tokyo",
                            preMarketStart: "08:00",
                            postMarketEnd: "17:00",
                        },
                        currency: "JPY",
                        exchanges: ["TSE"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: ".T",
                            validationPattern: "^\\d{4}(\\.T)?$",
                            validationMessage: "Invalid JP stock symbol format (e.g., 7203)",
                            example: "7203",
                        },
                        uiConfig: {
                            severity: "contrast",
                        },
                    },
                    {
                        code: "KR",
                        name: "韓股",
                        nameEn: "South Korea Stock",
                        enabled: true,
                        priority: 6,
                        aliases: [],
                        tradingHours: {
                            open: "09:00",
                            close: "15:30",
                            timezone: "Asia/Seoul",
                            preMarketStart: "08:00",
                            postMarketEnd: "17:30",
                        },
                        currency: "KRW",
                        exchanges: ["KRX"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: ".KS",
                            validationPattern: "^\\d{6}(\\.KS)?$",
                            validationMessage: "Invalid KR stock symbol format (e.g., 005930)",
                            example: "005930",
                        },
                        uiConfig: {
                            severity: "contrast",
                        },
                    },
                    {
                        code: "UK",
                        name: "英股",
                        nameEn: "UK Stock",
                        enabled: true,
                        priority: 7,
                        aliases: ["LSE"],
                        tradingHours: {
                            open: "08:00",
                            close: "16:30",
                            timezone: "Europe/London",
                            preMarketStart: "07:00",
                            postMarketEnd: "18:30",
                        },
                        currency: "GBP",
                        exchanges: ["LSE"],
                        is24x7: false,
                        category: "stock",
                        symbolConfig: {
                            suffix: ".L",
                            validationPattern: "^[A-Z0-9]{2,6}(\\.L)?$",
                            validationMessage: "Invalid UK stock symbol format (e.g., VOD, HSBA.L)",
                            example: "HSBA.L",
                        },
                        uiConfig: {
                            severity: "danger",
                        },
                    },
                    {
                        code: "COMMODITY",
                        name: "商品",
                        nameEn: "Commodity",
                        enabled: true,
                        priority: 8,
                        aliases: [],
                        tradingHours: {
                            open: "00:00",
                            close: "23:59",
                            timezone: "America/New_York",
                        },
                        currency: "USD",
                        exchanges: ["GLOBAL"],
                        is24x7: true,
                        category: "commodity",
                        symbolConfig: {
                            suffix: "",
                            validationPattern: "^[A-Z]{2,5}$",
                            validationMessage: "Invalid commodity symbol format (e.g., GC, CL)",
                            example: "GC",
                        },
                        uiConfig: {
                            severity: "warn",
                        },
                    },
                    {
                        code: "CRYPTO",
                        name: "加密貨幣",
                        nameEn: "Cryptocurrency",
                        enabled: true,
                        priority: 9,
                        aliases: [],
                        tradingHours: {
                            open: "00:00",
                            close: "23:59",
                            timezone: "UTC",
                        },
                        currency: "USD",
                        exchanges: ["CRYPTO"],
                        is24x7: true,
                        category: "crypto",
                        symbolConfig: {
                            suffix: "-USD",
                            validationPattern: "^[A-Z]{3,10}(-USD)?$",
                            validationMessage: "Invalid crypto symbol format (e.g., BTC, ETH)",
                            example: "BTC",
                        },
                        uiConfig: {
                            severity: "help",
                        },
                    },
                ],
            });

            await settings.save();
            console.log("✅ 預設市場配置建立完成");
        }
        return settings;
    }
}

// 建立單例實例
export const marketConfigService = new MarketConfigService();
