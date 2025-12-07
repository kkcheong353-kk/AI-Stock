import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ENV } from "@/config";
import { ApiKeyManager } from "@/services/config/ApiKeyManager";

async function getGoogleApiKey(): Promise<{ key: string; keyId: string }> {
    try {
        return await ApiKeyManager.getNextApiKey("google");
    } catch (error) {
        // Fallback to ENV if configured
        if (ENV.GOOGLE_GENAI_API_KEY) {
            return { key: ENV.GOOGLE_GENAI_API_KEY, keyId: "env-var" };
        }
        throw error;
    }
}

// Create LLM factory functions
export const createQuickThinkingLLM = async () => {
    const { key: apiKey, keyId } = await getGoogleApiKey();
    const llm = new ChatGoogleGenerativeAI({
        // model: "gemini-2.0-flash-lite",
        model: "gemini-2.5-flash-lite",
        temperature: 0.3,
        maxOutputTokens: 8192,
        apiKey,
    });
    return { llm, apiKey, keyId };
};

export const createDeepThinkingLLM = async () => {
    const { key: apiKey, keyId } = await getGoogleApiKey();
    const llm = new ChatGoogleGenerativeAI({
        // model: "gemini-2.0-flash-lite",
        model: "gemini-2.5-flash-lite",
        temperature: 0.7,
        maxOutputTokens: 8192,
        apiKey,
    });
    return { llm, apiKey, keyId };
};
