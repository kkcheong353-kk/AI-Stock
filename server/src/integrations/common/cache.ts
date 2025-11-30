import { getConfigValue } from "@/config";

/**
 * Generic in-memory cache for integration data
 * Supports time-based expiration and periodic cleanup
 */
class IntegrationCache<T = any> {
    private cache: Map<string, { data: T; timestamp: number }>;
    private expiryMs: number;
    private cleanupInterval: NodeJS.Timeout;

    /**
     * @param expiryMs Cache expiration time in milliseconds (default: ENV.API_CACHE_EXPIRY_MS)
     * @param cleanupIntervalMs Interval for periodic cleanup in milliseconds (default: 10 minutes)
     */
    //constructor(expiryMs: number = ENV.API_CACHE_EXPIRY_MS, cleanupIntervalMs: number = 10 * 60 * 1000) {
    constructor(expiryMs: number = 5 * 60 * 1000, cleanupIntervalMs: number = 10 * 60 * 1000) {
        this.cache = new Map<string, { data: T; timestamp: number }>();
        this.expiryMs = expiryMs;

        // Start periodic cleanup
        this.cleanupInterval = setInterval(() => this.clearExpired(), cleanupIntervalMs);
    }

    /**
     * Get data from cache if valid
     */
    public async get(key: string): Promise<T | null> {
        const cached = this.cache.get(key);
        if (cached) {
            // Get dynamic expiry
            const expiryMs = await this.getExpiryMs();

            if (Date.now() - cached.timestamp < expiryMs) {
                console.log(`🔄 Using cached data for ${key}`);
                return cached.data;
            } else {
                // Expired
                this.cache.delete(key);
            }
        }
        return null;
    }

    /**
     * Set data to cache
     */
    public set(key: string, data: T): void {
        this.cache.set(key, { data, timestamp: Date.now() });
    }

    /**
     * Delete specific key
     */
    public delete(key: string): void {
        this.cache.delete(key);
    }

    /**
     * Clear all cache
     */
    public clear(): void {
        this.cache.clear();
    }

    /**
     * Get cache statistics
     */
    public getStats(): { size: number; keys: string[] } {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys()),
        };
    }

    /**
     * Stop the cleanup interval (useful for testing or shutdown)
     */
    public dispose(): void {
        clearInterval(this.cleanupInterval);
    }

    /**
     * Helper to get expiry time from config or fallback
     */
    private async getExpiryMs(): Promise<number> {
        try {
            return await getConfigValue<number>("API_CACHE_EXPIRY_MS");
        } catch (e) {
            return this.expiryMs; // Fallback to constructor value
        }
    }

    /**
     * Remove expired entries
     */
    private async clearExpired(): Promise<void> {
        const now = Date.now();
        const expiryMs = await this.getExpiryMs();
        let expiredCount = 0;
        for (const [key, value] of this.cache.entries()) {
            if (now - value.timestamp > expiryMs) {
                this.cache.delete(key);
                expiredCount++;
            }
        }
        if (expiredCount > 0) {
            console.log(`🧹 Cleared ${expiredCount} expired cache entries`);
        }
    }
}

/**
 * Global singleton cache instance shared across all integrations
 * Use vendor-specific key prefixes to avoid collisions (e.g., "yfinance:stock_NVDA_...")
 */
export const globalCache = new IntegrationCache<any>();

// For backward compatibility, also export the class
export { IntegrationCache };
