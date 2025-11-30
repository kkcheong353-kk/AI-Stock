import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ENV } from "@/config";
import { ApiKeyManager } from "@/services/config/ApiKeyManager";

async function getGoogleApiKey(): Promise<string> {
    try {
        return await ApiKeyManager.getNextApiKey("google");
    } catch (error) {
        // Fallback to ENV if configured
        if (ENV.GOOGLE_GENAI_API_KEY) {
            return ENV.GOOGLE_GENAI_API_KEY;
        }
        throw error;
    }
}

// Create LLM factory functions
export const createQuickThinkingLLM = async () => {
    const apiKey = await getGoogleApiKey();
    return new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash-lite",
        temperature: 0.3,
        maxOutputTokens: 8192,
        apiKey,
    });
};

export const createDeepThinkingLLM = async () => {
    const apiKey = await getGoogleApiKey();
    return new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash-lite",
        temperature: 0.7,
        maxOutputTokens: 8192,
        apiKey,
    });
};
