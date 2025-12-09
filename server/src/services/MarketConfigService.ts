import { MarketSettings, IMarketConfig } from "../models/MarketSettings";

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
}

// 建立單例實例
export const marketConfigService = new MarketConfigService();
