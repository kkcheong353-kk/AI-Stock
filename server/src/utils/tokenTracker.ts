import { TokenUsage } from "../types/common";

export class TokenTracker {
    private usage: TokenUsage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

    add(newUsage: TokenUsage) {
        this.usage.inputTokens += newUsage.inputTokens;
        this.usage.outputTokens += newUsage.outputTokens;
        this.usage.totalTokens += newUsage.totalTokens;
    }

    get() {
        return { ...this.usage };
    }
}