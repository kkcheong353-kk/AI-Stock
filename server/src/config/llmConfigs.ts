import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenAI } from "@langchain/openai";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { ApiKeyManager } from "@/services/config/ApiKeyManager";
import { ENV } from "@/config";

export class LLMProviderFactory {
    static async createInstance(
        provider: string,
        config: {
            model: string;
            temperature: number;
            maxOutputTokens: number;
            apiKey: string;
        }
    ): Promise<BaseChatModel> {
        switch (provider) {
            case "google":
                return new ChatGoogleGenerativeAI({
                    model: config.model,
                    temperature: config.temperature,
                    maxOutputTokens: config.maxOutputTokens,
                    apiKey: config.apiKey,
                });

            case "deepseek":
                // DeepSeek is OpenAI compatible
                return new ChatOpenAI({
                    model: config.model,
                    temperature: config.temperature,
                    maxTokens: config.maxOutputTokens,
                    apiKey: config.apiKey,
                    configuration: {
                        baseURL: "https://api.deepseek.com",
                    },
                });

            case "openai":
                return new ChatOpenAI({
                    model: config.model,
                    temperature: config.temperature,
                    maxTokens: config.maxOutputTokens,
                    apiKey: config.apiKey,
                });

            case "anthropic":
                // Placeholder until @langchain/anthropic is installed/needed
                throw new Error("Anthropic provider not yet implemented");

            default:
                throw new Error(`Unsupported provider: ${provider}`);
        }
    }
}

// Create LLM factory functions
export const createQuickThinkingLLM = async () => {
    try {
        const keyData = await ApiKeyManager.getNextLLMKey("quick");

        const llm = await LLMProviderFactory.createInstance(keyData.provider, {
            model: keyData.model,
            temperature: keyData.temperature,
            maxOutputTokens: keyData.maxOutputTokens,
            apiKey: keyData.key,
        });

        return {
            llm,
            apiKey: keyData.key,
            keyId: keyData.keyId,
            provider: keyData.provider,
            model: keyData.model,
        };
    } catch (error) {
        // Fallback for critical failures if needed, but currently we rely on ApiKeyManager to throw
        throw error;
    }
};

export const createDeepThinkingLLM = async () => {
    try {
        const keyData = await ApiKeyManager.getNextLLMKey("deep");

        const llm = await LLMProviderFactory.createInstance(keyData.provider, {
            model: keyData.model,
            temperature: keyData.temperature,
            maxOutputTokens: keyData.maxOutputTokens,
            apiKey: keyData.key,
        });

        return {
            llm,
            apiKey: keyData.key,
            keyId: keyData.keyId,
            provider: keyData.provider,
            model: keyData.model,
        };
    } catch (error) {
        throw error;
    }
};
