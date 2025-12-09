export async function retryWithBackoff<T>(fn: () => Promise<T>, maxRetries: number = 3, initialDelay: number = 1000): Promise<T> {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error) {
            if (i === maxRetries - 1) throw error;

            const delay = initialDelay * Math.pow(2, i);
            console.warn(`Retry attempt ${i + 1}/${maxRetries} after ${delay}ms`);
            await sleep(delay);
        }
    }
    throw new Error("Max retries exceeded");
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
