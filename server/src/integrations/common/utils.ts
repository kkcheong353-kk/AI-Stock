/**
 * 隨機延遲以避免被偵測
 * @param min 最小延遲時間 (毫秒)
 * @param max 最大延遲時間 (毫秒)
 */
export function randomDelay(min: number = 1000, max: number = 3000): Promise<void> {
    const delay = Math.random() * (max - min) + min;
    return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * 暫停執行指定時間
 * @param ms 暫停時間 (毫秒)
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 帶有重試機制的 HTTP 請求 (使用 fetch)
 * @param url 請求 URL
 * @param maxRetries 最大重試次數
 * @param options fetch 選項
 */
export async function makeRequestWithRetry(url: string, maxRetries: number = 3, options: RequestInit = {}): Promise<string> {
    let lastError: Error | null = null;

    // 預設 User-Agent
    const defaultHeaders = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    };

    const fetchOptions = {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    };

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            // 第一次嘗試不一定需要延遲，或者延遲較短，這裡保留原本邏輯
            if (attempt > 1) {
                await randomDelay();
            }

            const response = await fetch(url, fetchOptions);

            if (response.status === 429) {
                const waitTime = Math.min(2000 * Math.pow(2, attempt - 1), 30000);
                console.log(`🔄 Attempt ${attempt}/${maxRetries} - Rate limited. Waiting ${waitTime}ms...`);
                await sleep(waitTime);
                continue;
            }

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.text();
        } catch (error) {
            lastError = error as Error;
            if (attempt < maxRetries) {
                const waitTime = Math.min(2000 * Math.pow(2, attempt - 1), 30000);
                console.log(`🔄 Attempt ${attempt}/${maxRetries} failed. Waiting ${waitTime}ms...`);
                await sleep(waitTime);
            }
        }
    }

    throw lastError || new Error("Failed after max retries");
}
